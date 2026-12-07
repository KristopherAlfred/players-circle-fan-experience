"""Disposable PostgreSQL 17 tests. No remote connection, psql, live data or staging apply.
Requires PostgreSQL binaries and tools/requirements.txt; root runs the cluster as nobody.
"""
import importlib.util
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import unittest
import psycopg
import psycopg.sql

ROOT = Path(__file__).resolve().parents[3]
PACKAGE = ROOT / 'docs/migration/staging-package'
PREFIX = ['runuser', '-u', 'nobody', '--'] if os.geteuid() == 0 else []
SPEC = importlib.util.spec_from_file_location('catalog_compare', ROOT / 'docs/migration/tools/compare-catalogs.py')
if SPEC is None or SPEC.loader is None:
    raise RuntimeError('Comparator missing')
COMPARATOR = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(COMPARATOR)
CAPTURE_SPEC = importlib.util.spec_from_file_location('catalog_capture', ROOT / 'docs/migration/tools/capture-catalog.py')
if CAPTURE_SPEC is None or CAPTURE_SPEC.loader is None:
    raise RuntimeError('Capture helper missing')
CAPTURE = importlib.util.module_from_spec(CAPTURE_SPEC)
CAPTURE_SPEC.loader.exec_module(CAPTURE)


def sql(path):
    return '\n'.join(line for line in path.read_text().splitlines() if not line.startswith('\\'))


class SqlChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = Path(tempfile.mkdtemp(prefix='fancircle-offline-', dir='/tmp'))
        cls.tmp.chmod(0o777)
        cls.data, cls.socket = cls.tmp / 'data', cls.tmp / 'socket'
        cls.socket.mkdir(mode=0o777)
        if PREFIX:
            os.chown(cls.socket, 65534, 65534)
        subprocess.run(PREFIX + ['initdb', '-D', str(cls.data), '--username=postgres', '--auth=trust', '--no-locale', '--encoding=UTF8'], check=True, stdout=subprocess.DEVNULL)
        subprocess.run(PREFIX + ['pg_ctl', '-D', str(cls.data), '-l', str(cls.tmp / 'server.log'), '-o', f"-k {cls.socket} -p 55432 -c listen_addresses=''", '-w', 'start'], check=True, stdout=subprocess.DEVNULL)
        cls.admin = psycopg.connect(host=str(cls.socket), port=55432, user='postgres', dbname='postgres', autocommit=True)
        cls.admin.execute('CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE ROLE supabase_admin;')
        cls.counter = 0

    @classmethod
    def tearDownClass(cls):
        cls.admin.close()
        subprocess.run(PREFIX + ['pg_ctl', '-D', str(cls.data), '-m', 'immediate', '-w', 'stop'], check=True, stdout=subprocess.DEVNULL)
        shutil.rmtree(cls.tmp)

    def setUp(self):
        type(self).counter += 1
        self.name = f'case_{self.counter}'
        self.admin.execute(f'CREATE DATABASE {self.name}')
        self.db = psycopg.connect(host=str(self.socket), port=55432, user='postgres', dbname=self.name, autocommit=True)
        self.db.execute("""
          CREATE SCHEMA auth; CREATE SCHEMA storage;
          CREATE TABLE auth.users(id uuid PRIMARY KEY, email text, email_confirmed_at timestamptz);
          CREATE TABLE auth.identities(id uuid, provider text);
          CREATE TABLE storage.buckets(id text PRIMARY KEY, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
          CREATE TABLE storage.objects(id uuid, bucket_id text, name text, metadata jsonb);
          CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS 'SELECT NULL::uuid';
          CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql AS 'SELECT NULL::jsonb';
          CREATE FUNCTION storage.foldername(text) RETURNS text[] LANGUAGE sql AS $$SELECT string_to_array($1, '/')$$;
          GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
        """, prepare=False)

    def tearDown(self):
        self.db.close()
        self.admin.execute(f'DROP DATABASE {self.name}')

    def run_check(self, path, error=None, text=None):
        query = sql(path) if text is None else text
        if error:
            with self.assertRaises(psycopg.Error) as caught:
                self.db.execute(query, prepare=False)
            self.assertIn(error, str(caught.exception))
            self.db.execute('ROLLBACK')
        else:
            self.db.execute(query, prepare=False)

    def restore(self, source=False):
        self.db.execute('CREATE SCHEMA cron; CREATE TABLE cron.job(active boolean);')
        if source:
            archive = ROOT / 'docs/migration/audit-only/source/supabase/baseline'
            query = sql(archive / 'public_schema.sql').replace('CREATE SCHEMA public;', 'CREATE SCHEMA IF NOT EXISTS public;')
            query += '\nSET search_path = public, pg_catalog;\n' + sql(archive / 'auth_triggers.sql') + '\n' + sql(archive / 'storage_policies.sql')
        else:
            query = sql(PACKAGE / '20261207000000_fancircle_source_schema_baseline.sql')
            # Local PostgreSQL lacks managed pg_cron. Exclude extension installation
            # only in this disposable fixture; never alter the actual candidate.
            query = re.sub(r'^CREATE EXTENSION IF NOT EXISTS pg_cron .*?;\s*', '', query, flags=re.M)
        self.db.execute(query, prepare=False)

    def fingerprint(self):
        row = self.db.execute(sql(PACKAGE / 'catalog-fingerprint.sql')).fetchone()
        self.assertIsNotNone(row)
        return row[0]

    def test_empty_managed_target_without_ledgers_passes(self):
        self.run_check(PACKAGE / 'preflight.sql')

    def test_capture_helper_enforces_read_only_queries(self):
        self.assertEqual(CAPTURE.capture(self.db, "SELECT '[1]'::jsonb"), [1])
        with self.assertRaises(psycopg.errors.ReadOnlySqlTransaction):
            CAPTURE.capture(self.db, 'CREATE TABLE public.not_allowed(id int)')
        self.assertIsNone(self.db.execute("SELECT to_regclass('public.not_allowed')").fetchone()[0])

    def test_any_supabase_migration_blocks_even_nonbaseline(self):
        self.db.execute("CREATE SCHEMA supabase_migrations; CREATE TABLE supabase_migrations.schema_migrations(version text); INSERT INTO supabase_migrations.schema_migrations VALUES ('20250101000000');")
        self.run_check(PACKAGE / 'preflight.sql', 'migration ledger is not empty')

    def test_empty_supabase_ledger_passes(self):
        self.db.execute('CREATE SCHEMA supabase_migrations; CREATE TABLE supabase_migrations.schema_migrations(version text);')
        self.run_check(PACKAGE / 'preflight.sql')

    def test_drizzle_history_blocks(self):
        self.db.execute('CREATE SCHEMA drizzle; CREATE TABLE drizzle.__drizzle_migrations(id int); INSERT INTO drizzle.__drizzle_migrations VALUES (1);')
        self.run_check(PACKAGE / 'preflight.sql', 'Drizzle ledger is not empty')

    def test_residual_function_view_and_enum_each_block(self):
        for create, drop in [
            ("CREATE FUNCTION public.residual() RETURNS int LANGUAGE sql AS 'SELECT 1'", 'DROP FUNCTION public.residual()'),
            ('CREATE VIEW public.residual AS SELECT 1', 'DROP VIEW public.residual'),
            ("CREATE TYPE public.residual AS ENUM ('x')", 'DROP TYPE public.residual'),
        ]:
            with self.subTest(create=create):
                self.db.execute(create)
                self.run_check(PACKAGE / 'preflight.sql', 'unexpected public application objects')
                self.db.execute(drop)

    def test_missing_managed_storage_blocks(self):
        self.db.execute('DROP TABLE storage.objects')
        self.run_check(PACKAGE / 'preflight.sql', 'managed Auth/Storage tables are missing')

    def test_users_buckets_and_active_jobs_each_block(self):
        for create, cleanup, error in [
            ("INSERT INTO auth.users VALUES (gen_random_uuid(),NULL,NULL)", 'DELETE FROM auth.users', 'contains users'),
            ("INSERT INTO storage.buckets VALUES ('unexpected','unexpected',false,NULL,NULL)", 'DELETE FROM storage.buckets', 'contains users'),
            ('CREATE SCHEMA cron; CREATE TABLE cron.job(active boolean); INSERT INTO cron.job VALUES (true)', 'DROP SCHEMA cron CASCADE', 'active destination schedules'),
        ]:
            with self.subTest(error=error):
                self.db.execute(create, prepare=False)
                self.run_check(PACKAGE / 'preflight.sql', error)
                self.db.execute(cleanup, prepare=False)

    def test_missing_cron_is_reported_by_full_verifier(self):
        self.restore()
        self.run_check(PACKAGE / 'verify-schema-only.sql', 'pg_cron extension is missing')

    def test_candidate_without_lookup_fix_reproduces_original_restore_failure(self):
        self.db.execute('CREATE SCHEMA cron; CREATE TABLE cron.job(active boolean);')
        query = sql(PACKAGE / '20261207000000_fancircle_source_schema_baseline.sql')
        query = re.sub(r'^CREATE EXTENSION IF NOT EXISTS pg_cron .*?;\s*', '', query, flags=re.M)
        query = query.replace('SET search_path = public, pg_catalog;', '')
        self.run_check(PACKAGE / 'preflight.sql', 'type "app_role" does not exist', text=query)

    def test_all_other_verifier_checks_pass_and_revoked_grant_fails(self):
        self.restore()
        query = sql(PACKAGE / 'verify-schema-only.sql')
        query = re.sub(r"  if not exists \(select 1 from pg_catalog.pg_extension where extname = 'pg_cron'\) then.*?  end if;", '', query, flags=re.S)
        self.run_check(PACKAGE / 'verify-schema-only.sql', text=query)
        self.db.execute('REVOKE INSERT ON public.circle_events FROM service_role')
        self.run_check(PACKAGE / 'verify-schema-only.sql', 'required table access', text=query)

    def test_source_and_candidate_catalogs_match_and_drift_is_detected(self):
        self.restore(source=True)
        expected = self.fingerprint()
        output = os.environ.get('FANCIRCLE_REFERENCE_OUTPUT')
        if output:
            Path(output).write_text(json.dumps(expected, indent=2) + '\n')
        self.db.execute('DROP SCHEMA public CASCADE; CREATE SCHEMA public; DROP SCHEMA cron CASCADE;')
        self.restore()
        actual = self.fingerprint()
        self.assertEqual(COMPARATOR.compare(expected, actual), {'missing': [], 'unexpected': [], 'changed': []})
        self.db.execute('ALTER TABLE public.circle_events ADD COLUMN drift text')
        result = COMPARATOR.compare(expected, self.fingerprint())
        self.assertIn(['column','circle_events.drift'], result['unexpected'])
        self.db.execute("ALTER FUNCTION public.circle_event_spots(uuid) SET search_path = public, pg_catalog")
        result = COMPARATOR.compare(expected, self.fingerprint())
        self.assertTrue(any(k[0] == 'function' and k[1].startswith('circle_event_spots(') for k in result['changed']))
        self.db.execute('DROP INDEX public.athlete_ai_insights_athlete_idx')
        self.assertIn(['index','athlete_ai_insights_athlete_idx'], COMPARATOR.compare(expected,self.fingerprint())['missing'])
        trigger = self.db.execute("SELECT tgname FROM pg_trigger WHERE tgrelid='public.circle_events'::regclass AND NOT tgisinternal ORDER BY tgname LIMIT 1").fetchone()
        self.assertIsNotNone(trigger)
        self.db.execute(psycopg.sql.SQL('ALTER TABLE public.circle_events DISABLE TRIGGER {}').format(psycopg.sql.Identifier(trigger[0])))
        self.assertIn(['trigger', f'public.circle_events.{trigger[0]}'], COMPARATOR.compare(expected,self.fingerprint())['changed'])
        self.db.execute('ALTER TABLE public.circle_events ADD CONSTRAINT drift_check CHECK (length(title) > 0)')
        self.assertIn(['constraint','circle_events.drift_check'], COMPARATOR.compare(expected,self.fingerprint())['unexpected'])
        self.db.execute('CREATE POLICY drift_policy ON public.circle_events FOR SELECT TO anon USING (true)')
        self.assertIn(['policy','public.circle_events.drift_policy'], COMPARATOR.compare(expected,self.fingerprint())['unexpected'])
        self.db.execute('REVOKE SELECT ON public.circle_events FROM service_role')
        self.assertIn(['table_acl','circle_events'], COMPARATOR.compare(expected,self.fingerprint())['changed'])

    def test_live_inventory_runs_read_only_with_optional_ledgers_absent(self):
        self.run_check(ROOT / 'docs/migration/live-inventory.sql')


if __name__ == '__main__':
    unittest.main(verbosity=2)
