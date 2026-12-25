import {
  buildGeneratedMigrationSql,
  formatMigrationTimestamp,
  isDestructiveStatement,
  parseMigrationCliArgs,
  slugifyMigrationName,
} from './migrate.helpers';

describe('migrate.helpers (Unit Tests)', () => {
  it('slugifies migration names safely', () => {
    expect(slugifyMigrationName('Add N3 Recovery Fields!')).toBe('add_n3_recovery_fields');
    expect(slugifyMigrationName('   ')).toBe('schema_update');
  });

  it('formats UTC timestamp deterministically for filenames', () => {
    const ts = formatMigrationTimestamp(new Date('2026-12-25T09:35:04Z'));
    expect(ts).toBe('20261225_093504');
  });

  it('detects destructive SQL statements accurately', () => {
    expect(isDestructiveStatement('DROP INDEX "idx_custom"')).toBe(true);
    expect(isDestructiveStatement('ALTER TABLE "diet_plans" DROP COLUMN "oldCol"')).toBe(true);
    expect(isDestructiveStatement('ALTER TABLE "diet_plans" ADD COLUMN "newCol" text')).toBe(false);
    expect(isDestructiveStatement('CREATE TABLE IF NOT EXISTS "foo" (id int)')).toBe(false);
  });

  it('comments out destructive DROP statements while keeping additive statements executable', () => {
    const res = buildGeneratedMigrationSql(
      'add_recovery_cols',
      [
        { query: 'ALTER TABLE "diet_plans" ADD COLUMN "triggerType" character varying(40)' },
        { query: 'DROP INDEX "idx_diet_plans_user_type_created"' },
      ],
      new Date('2026-12-25T09:35:04Z'),
    );

    expect(res.isEmpty).toBe(false);
    expect(res.executableCount).toBe(1);
    expect(res.reviewCount).toBe(1);
    expect(res.sql).toContain('BEGIN;');
    expect(res.sql).toContain('COMMIT;');
    expect(res.sql).toContain('ALTER TABLE "diet_plans" ADD COLUMN "triggerType"');
    expect(res.sql).toContain('-- [REVIEW BEFORE UNCOMMENTING]');
    expect(res.sql).toContain('-- DROP INDEX "idx_diet_plans_user_type_created"');
  });

  it('returns empty result when TypeORM produces no schema diff', () => {
    const res = buildGeneratedMigrationSql('noop', []);
    expect(res.isEmpty).toBe(true);
    expect(res.sql).toBe('');
  });

  it('parses CLI commands and flags cleanly', () => {
    expect(parseMigrationCliArgs(['sync', 'add', 'foo', '--dry-run'])).toEqual({
      command: 'sync',
      name: 'add_foo',
      dryRun: true,
      baseline: false,
      empty: false,
      file: undefined,
    });
    expect(parseMigrationCliArgs(['--baseline'])).toEqual({
      command: 'up',
      name: 'schema_update',
      dryRun: false,
      baseline: true,
      empty: false,
      file: undefined,
    });
    expect(parseMigrationCliArgs(['up', '--file=20261225_n3.sql'])).toEqual({
      command: 'up',
      name: 'schema_update',
      dryRun: false,
      baseline: false,
      empty: false,
      file: '20261225_n3.sql',
    });
  });
});
