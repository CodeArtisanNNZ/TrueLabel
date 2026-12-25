// Pure helper utilities for TrueLabel PostgreSQL migration CLI
import * as fs from 'fs';
import * as path from 'path';

export interface ParsedMigrationArgs {
  command: 'up' | 'generate' | 'sync';
  name: string;
  dryRun: boolean;
  baseline: boolean;
  empty: boolean;
  file?: string;
}

export interface GeneratedSqlResult {
  sql: string;
  executableCount: number;
  reviewCount: number;
  isEmpty: boolean;
}

export function slugifyMigrationName(input: string): string {
  const cleaned = String(input || 'schema_update')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
  return cleaned || 'schema_update';
}

export function formatMigrationTimestamp(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate()),
    '_',
    pad(date.getUTCHours()),
    pad(date.getUTCMinutes()),
    pad(date.getUTCSeconds()),
  ].join('');
}

export function listSqlMigrations(migrationsDir: string): string[] {
  if (!fs.existsSync(migrationsDir)) {
    return [];
  }
  return fs
    .readdirSync(migrationsDir)
    .filter((f) => f.toLowerCase().endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b));
}

export function isDestructiveStatement(query: string): boolean {
  const trimmed = String(query || '').trim();
  return /^\s*(DROP\s+TABLE|DROP\s+INDEX|DROP\s+CONSTRAINT|ALTER\s+TABLE\s+.*\s+DROP\s+)/i.test(
    trimmed,
  );
}

/**
 * Build a safe, transaction-wrapped PostgreSQL migration SQL file from TypeORM upQueries.
 * Destructive DROP statements are commented out for manual review to protect hand-crafted
 * indexes and live production data.
 */
export function buildGeneratedMigrationSql(
  migrationName: string,
  upQueries: Array<{ query: string }>,
  date: Date = new Date(),
): GeneratedSqlResult {
  const queries = (upQueries || [])
    .map((q) => (q?.query || '').trim().replace(/;+$/, ''))
    .filter(Boolean);

  if (queries.length === 0) {
    return {
      sql: '',
      executableCount: 0,
      reviewCount: 0,
      isEmpty: true,
    };
  }

  let executableCount = 0;
  let reviewCount = 0;
  const bodyLines: string[] = [];

  for (const q of queries) {
    if (isDestructiveStatement(q)) {
      reviewCount += 1;
      bodyLines.push(`-- [REVIEW BEFORE UNCOMMENTING] Destructive diff skipped automatically:`);
      bodyLines.push(
        q
          .split('\n')
          .map((line) => `-- ${line}`)
          .join('\n') + ';',
      );
      bodyLines.push('');
    } else {
      executableCount += 1;
      bodyLines.push(`${q};`);
      bodyLines.push('');
    }
  }

  const sql = [
    `-- TrueLabel Auto-Generated Migration: ${migrationName}`,
    `-- Generated at (UTC): ${date.toISOString()}`,
    `-- Safe statements: ${executableCount} | Commented for review: ${reviewCount}`,
    '',
    'BEGIN;',
    '',
    ...bodyLines,
    'COMMIT;',
    '',
  ].join('\n');

  return {
    sql,
    executableCount,
    reviewCount,
    isEmpty: false,
  };
}

export function buildEmptyMigrationTemplate(
  migrationName: string,
  date: Date = new Date(),
): string {
  return [
    `-- TrueLabel Migration: ${migrationName}`,
    `-- Created at (UTC): ${date.toISOString()}`,
    '',
    'BEGIN;',
    '',
    '-- Write idempotent SQL statements here (e.g. ALTER TABLE ... ADD COLUMN IF NOT EXISTS ...)',
    '',
    'COMMIT;',
    '',
  ].join('\n');
}

export function parseMigrationCliArgs(argv: string[]): ParsedMigrationArgs {
  const raw = [...argv];
  let command: ParsedMigrationArgs['command'] = 'up';
  const positional: string[] = [];
  let dryRun = false;
  let baseline = false;
  let empty = false;
  let file: string | undefined;

  for (let i = 0; i < raw.length; i += 1) {
    const arg = raw[i];
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--baseline') {
      baseline = true;
    } else if (arg === '--empty') {
      empty = true;
    } else if (arg === '--file' && raw[i + 1]) {
      file = path.basename(raw[i + 1]);
      i += 1;
    } else if (arg.startsWith('--file=')) {
      file = path.basename(arg.slice('--file='.length));
    } else if (!arg.startsWith('--')) {
      positional.push(arg);
    }
  }

  if (positional.length > 0) {
    const first = positional[0].toLowerCase();
    if (first === 'generate' || first === 'sync' || first === 'up') {
      command = first;
      positional.shift();
    }
  }

  const name = slugifyMigrationName(positional.join('_') || 'schema_update');
  return { command, name, dryRun, baseline, empty, file };
}
