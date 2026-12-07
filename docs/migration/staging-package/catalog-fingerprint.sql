-- Read-only definition fingerprint. Emits names and hashes, not function bodies,
-- records, credentials or object paths. Run with the same PostgreSQL major version
-- and role on reference/source/staging; hashes are comparison aids, not security proofs.
with app_relations as (
  select c.* from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r','p','v','m','S','f')
    and not exists (select 1 from pg_depend d where d.classid = 'pg_class'::regclass and d.objid = c.oid and d.deptype = 'e')
), app_functions as (
  select p.* from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')
), records(kind, key, definition) as (
  select 'relation', c.relname::text, jsonb_build_object('kind',c.relkind,'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,'persistence',c.relpersistence,
    'view',case when c.relkind in ('v','m') then pg_get_viewdef(c.oid,false) end,'options',c.reloptions)::text from app_relations c
  union all
  select 'column', c.relname || '.' || a.attname,
    jsonb_build_object('position',a.attnum,'type',format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull,
    'default',pg_get_expr(d.adbin,d.adrelid,false),'identity',a.attidentity,'generated',a.attgenerated,
    'collation',co.collname)::text
  from app_relations c join pg_attribute a on a.attrelid=c.oid
  left join pg_attrdef d on d.adrelid=c.oid and d.adnum=a.attnum
  left join pg_collation co on co.oid=a.attcollation
  where a.attnum>0 and not a.attisdropped
  union all
  select 'constraint', c.relname || '.' || con.conname,
    jsonb_build_object('definition',pg_get_constraintdef(con.oid,false),'validated',con.convalidated)::text
  from app_relations c join pg_constraint con on con.conrelid=c.oid
  union all
  select 'index', ci.relname::text,
    jsonb_build_object('definition',pg_get_indexdef(i.indexrelid),'valid',i.indisvalid,'ready',i.indisready)::text
  from app_relations c join pg_index i on i.indrelid=c.oid join pg_class ci on ci.oid=i.indexrelid
  union all
  select 'function', p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')',
    jsonb_build_object('definition',pg_get_functiondef(p.oid),'security_definer',p.prosecdef,'config',p.proconfig)::text from app_functions p
  union all
  select 'trigger', n.nspname || '.' || c.relname || '.' || t.tgname,
    jsonb_build_object('definition',pg_get_triggerdef(t.oid,false),'enabled',t.tgenabled)::text
  from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
  where not t.tgisinternal and (n.nspname='public' or (n.nspname='auth' and c.relname='users' and t.tgname in ('circle_profile_signup','grant_bootstrap_admin')))
  union all
  select 'policy', schemaname || '.' || tablename || '.' || policyname,
    jsonb_build_object('permissive',permissive,'roles',(select jsonb_agg(r order by r) from unnest(roles) r),'command',cmd,'using',qual,'check',with_check)::text
  from pg_policies where schemaname='public' or (schemaname='storage' and tablename='objects' and policyname in
    ('sponsor_storage_admin_read','sponsor_storage_admin_insert','Event media upload','Event media read','sponsor_storage_admin_update','sponsor_storage_admin_delete'))
  union all
  select 'enum', t.typname::text, jsonb_agg(e.enumlabel order by e.enumsortorder)::text
  from pg_type t join pg_namespace n on n.oid=t.typnamespace join pg_enum e on e.enumtypid=t.oid
  where n.nspname='public' group by t.typname
  union all
  select 'table_acl', c.relname::text, coalesce((select jsonb_agg(jsonb_build_array(
    coalesce(r.rolname,'PUBLIC'),a.privilege_type,a.is_grantable) order by coalesce(r.rolname,'PUBLIC'),a.privilege_type,a.is_grantable)
    from aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a left join pg_roles r on r.oid=a.grantee),'[]'::jsonb)::text
  from app_relations c where c.relkind in ('r','p','v','m','f')
  union all
  select 'function_acl', p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')',
    coalesce((select jsonb_agg(jsonb_build_array(coalesce(r.rolname,'PUBLIC'),a.privilege_type,a.is_grantable)
      order by coalesce(r.rolname,'PUBLIC'),a.privilege_type,a.is_grantable)
      from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a left join pg_roles r on r.oid=a.grantee),'[]'::jsonb)::text
  from app_functions p
  union all
  select 'default_acl', r.rolname || '.' || d.defaclobjtype::text,
    coalesce((select jsonb_agg(jsonb_build_array(coalesce(g.rolname,'PUBLIC'),a.privilege_type,a.is_grantable)
      order by coalesce(g.rolname,'PUBLIC'),a.privilege_type,a.is_grantable)
      from aclexplode(d.defaclacl) a left join pg_roles g on g.oid=a.grantee),'[]'::jsonb)::text
  from pg_default_acl d join pg_roles r on r.oid=d.defaclrole join pg_namespace n on n.oid=d.defaclnamespace where n.nspname='public'
  union all
  select 'schema_usage', r.rolname::text, jsonb_build_object('usage',has_schema_privilege(r.rolname,'public','USAGE'),'create',has_schema_privilege(r.rolname,'public','CREATE'))::text
  from pg_roles r where r.rolname in ('anon','authenticated','service_role')
)
select coalesce(jsonb_agg(jsonb_build_object('kind',kind,'key',key,'hash',md5(definition)) order by kind,key),'[]'::jsonb) as catalog
from records;
