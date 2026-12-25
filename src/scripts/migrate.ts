// TrueLabel PostgreSQL Migration Generator & Runner CLI
// Usage:
//   npm run db:migrate                     -> Apply pending SQL migrations in database/migrations/
//   npm run db:migrate:dry-run             -> Preview pending migrations without executing
//   npm run db:migrate -- --baseline       -> Mark existing SQL files as already applied
//   npm run db:migrate -- --file <name>    -> Run a single SQL migration file
//   npm run db:migrate:generate -- <name>  -> Generate timestamped SQL diff from TypeORM entities
//   npm run db:migrate:sync -- <name>      -> Generate SQL diff AND apply immediately to database
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';
import { Client } from 'pg';
import { DataSource } from 'typeorm';
import { ALL_ENTITIES } from '../config/database.config';
import {
  buildEmptyMigrationTemplate,
  buildGeneratedMigrationSql,
  formatMigrationTimestamp,
  listSqlMigrations,
  parseMigrationCliArgs,
} from './migrate.helpers';

dotenv.config();

const MIGRATIONS_DIR = path.resolve(process.cwd(), 'database', 'migrations');

function getPgClientConfig() {
  const databaseUrl = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;
  if (databaseUrl) {
    return {
      connectionString: databaseUrl,
      ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
      connectionTimeoutMillis: 15000,
    };
  }
  if (process.env.DB_TYPE === 'postgres') {
    return {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432', 10),
      user: process.env.DB_USERNAME || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'postgres',
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      connectionTimeoutMillis: 15000,
    };
  }
  throw new Error(
    'No PostgreSQL connection configured. Set DATABASE_URL (or DB_TYPE=postgres) in .env.',
  );
}

async function ensureMigrationsTable(client: Client): Promise<void> {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

async function getAppliedMigrations(client: Client): Promise<Set<string>> {
  const res = await client.query<{ filename: string }>(
    'SELECT filename FROM schema_migrations ORDER BY filename ASC',
  );
  return new Set(res.rows.map((r) => r.filename));
}

async function generateMigrationFile(
  name: string,
  options: { empty: boolean },
): Promise<{ filePath: string | null; filename: string | null; executableCount: number }> {
  fs.mkdirSync(MIGRATIONS_DIR, { recursive: true });
  const now = new Date();
  const filename = `${formatMigrationTimestamp(now)}_${name}.sql`;
  const filePath = path.join(MIGRATIONS_DIR, filename);

  if (options.empty) {
    fs.writeFileSync(filePath, buildEmptyMigrationTemplate(name, now), 'utf8');
    console.log(`Created empty migration template: ${path.relative(process.cwd(), filePath)}`);
    return { filePath, filename, executableCount: 0 };
  }

  const databaseUrl = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;
  const ds = new DataSource({
    type: 'postgres',
    ...(databaseUrl
      ? {
          url: databaseUrl,
          ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
        }
      : {
          host: process.env.DB_HOST || 'localhost',
          port: parseInt(process.env.DB_PORT || '5432', 10),
          username: process.env.DB_USERNAME || 'postgres',
          password: process.env.DB_PASSWORD || 'postgres',
          database: process.env.DB_NAME || 'postgres',
          ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
        }),
    entities: ALL_ENTITIES,
    synchronize: false,
    extra: { connectionTimeoutMillis: 15000 },
  });

  await ds.initialize();
  try {
    const sqlInMemory = await ds.driver.createSchemaBuilder().log();
    const generated = buildGeneratedMigrationSql(name, sqlInMemory.upQueries, now);

    if (generated.isEmpty) {
      console.log('Schema is already in sync with TypeORM entities — no migration file created.');
      return { filePath: null, filename: null, executableCount: 0 };
    }

    fs.writeFileSync(filePath, generated.sql, 'utf8');
    console.log(`Generated migration: ${path.relative(process.cwd(), filePath)}`);
    console.log(
      `  Safe executable statements: ${generated.executableCount} | Commented for review: ${generated.reviewCount}`,
    );
    return { filePath, filename, executableCount: generated.executableCount };
  } finally {
    await ds.destroy();
  }
}

async function applyPendingMigrations(options: {
  dryRun: boolean;
  baseline: boolean;
  file?: string;
}): Promise<void> {
  const client = new Client(getPgClientConfig());
  await client.connect();

  try {
    await ensureMigrationsTable(client);
    const applied = await getAppliedMigrations(client);
    const allFiles = options.file
      ? [options.file]
      : listSqlMigrations(MIGRATIONS_DIR);

    for (const f of allFiles) {
      const fullPath = path.join(MIGRATIONS_DIR, f);
      if (!fs.existsSync(fullPath)) {
        throw new Error(`Migration file not found: ${fullPath}`);
      }
    }

    const pending = allFiles.filter((f) => !applied.has(f));

    if (pending.length === 0) {
      console.log(`All ${allFiles.length} migration(s) are already applied.`);
      return;
    }

    if (options.dryRun) {
      console.log(`[DRY RUN] ${pending.length} pending migration(s):`);
      for (const f of pending) {
        console.log(`  - ${f}`);
      }
      return;
    }

    if (options.baseline) {
      for (const f of pending) {
        await client.query(
          'INSERT INTO schema_migrations (filename) VALUES ($1) ON CONFLICT (filename) DO NOTHING',
          [f],
        );
      }
      console.log(`Baselined ${pending.length} existing migration(s) without executing SQL.`);
      return;
    }

    let appliedCount = 0;
    for (const f of pending) {
      const fullPath = path.join(MIGRATIONS_DIR, f);
      const sql = fs.readFileSync(fullPath, 'utf8').trim();
      if (!sql) {
        console.log(`Skipping empty migration: ${f}`);
        continue;
      }

      console.log(`Applying migration: ${f} ...`);
      await client.query(sql);
      await client.query(
        'INSERT INTO schema_migrations (filename) VALUES ($1) ON CONFLICT (filename) DO NOTHING',
        [f],
      );
      appliedCount += 1;
      console.log(`  Applied: ${f}`);
    }

    console.log(`Done. Applied ${appliedCount} migration(s).`);
  } finally {
    await client.end().catch(() => {});
  }
}

async function main(): Promise<void> {
  const args = parseMigrationCliArgs(process.argv.slice(2));

  if (args.command === 'generate') {
    await generateMigrationFile(args.name, { empty: args.empty });
    return;
  }

  if (args.command === 'sync') {
    const gen = await generateMigrationFile(args.name, { empty: false });
    if (gen.filename && gen.executableCount > 0) {
      await applyPendingMigrations({
        dryRun: args.dryRun,
        baseline: false,
        file: gen.filename,
      });
    } else if (gen.filename && gen.executableCount === 0) {
      console.log(
        'Generated file contains only commented statements for manual review; skipping auto-apply.',
      );
    }
    return;
  }

  await applyPendingMigrations({
    dryRun: args.dryRun,
    baseline: args.baseline,
    file: args.file,
  });
}

main().catch((err) => {
  console.error('Migration command failed:', err?.message || err);
  process.exit(1);
});
