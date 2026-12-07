#!/usr/bin/env python3
"""Authorized Cursor/local use only. Reads a catalog with PG* credentials; no writes."""
import argparse
import json
import os
from pathlib import Path
import psycopg

STAGING_REF = 'lzbqhvlrohxjujtnuyle'


def capture(connection, query):
    with connection.transaction():
        connection.execute('SET TRANSACTION READ ONLY')
        connection.execute("SET LOCAL statement_timeout = '60s'")
        connection.execute("SET LOCAL lock_timeout = '3s'")
        connection.execute('SET LOCAL search_path = public, pg_catalog')
        row = connection.execute(query).fetchone()
        if row is None:
            raise RuntimeError('Catalog returned no result')
        return row[0]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--target', choices=['source', 'staging'], required=True)
    parser.add_argument('--confirm-project-ref', required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    host, user = os.environ.get('PGHOST', ''), os.environ.get('PGUSER', '')
    if not host or os.environ.get('PGSSLMODE') not in ('require', 'verify-ca', 'verify-full'):
        raise SystemExit('STOP: protected PG connection and TLS required; use the project Connect panel.')
    if args.target == 'staging' and args.confirm_project_ref != STAGING_REF:
        raise SystemExit('STOP: wrong staging reference.')
    if args.target == 'source' and args.confirm_project_ref == STAGING_REF:
        raise SystemExit('STOP: source and staging must not be confused.')
    direct = host == f'db.{args.confirm_project_ref}.supabase.co'
    pooler = host.endswith('.pooler.supabase.com') and user == f'postgres.{args.confirm_project_ref}'
    if not (direct or pooler):
        raise SystemExit('STOP: host/user do not identify the confirmed project. Review Connect settings; no fallback attempted.')
    query = (Path(__file__).parents[1] / 'staging-package/catalog-fingerprint.sql').read_text()
    # Errors may contain connection details. Do not echo provider error text here.
    try:
        with psycopg.connect(connect_timeout=10) as connection:
            rows = capture(connection, query)
    except psycopg.Error:
        raise SystemExit('STOP: read-only catalog capture failed. Review credentials/permissions privately in Cursor.')
    args.output.parent.mkdir(parents=True, exist_ok=True)
    fd = os.open(args.output, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, 'w') as output:
        json.dump(rows, output, indent=2)
        output.write('\n')
    print(f'Captured {len(rows)} definition fingerprints; no data rows or function bodies exported.')
