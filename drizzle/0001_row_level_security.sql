-- Doc 03 (data model) §7: row-level security and the two lookup functions.
--
-- The app connects as `app_user`, a non-owner role, so table ownership can't
-- be used to bypass RLS (doc 03 §2). Migrations themselves keep running as
-- the owning role from DATABASE_URL.
--
-- Password below is a fixed, non-secret dev/CI value -- same convention the
-- repo already uses for POSTGRES_PASSWORD in docker-compose.yml. Production
-- must set a real password out of band (e.g. `alter role app_user password
-- '...'` run once, outside of version control) before pointing the app's
-- DATABASE_URL at this role.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'app_user') then
    create role app_user login password 'app_user_dev_only';
  end if;
end
$$;

grant usage on schema public to app_user;
grant select, insert, update, delete on all tables in schema public to app_user;
grant usage, select on all sequences in schema public to app_user;

-- church is the tenant root: it isn't scoped by a church_id FK to another
-- row, so its policy matches on its own id instead (doc 03 §7).
alter table church enable row level security;
alter table church force row level security;
create policy tenant_isolation on church
  using (id = current_setting('app.church_id', true)::uuid)
  with check (id = current_setting('app.church_id', true)::uuid);

alter table church_membership enable row level security;
alter table church_membership force row level security;
create policy tenant_isolation on church_membership
  using (church_id = current_setting('app.church_id', true)::uuid)
  with check (church_id = current_setting('app.church_id', true)::uuid);

alter table "group" enable row level security;
alter table "group" force row level security;
create policy tenant_isolation on "group"
  using (church_id = current_setting('app.church_id', true)::uuid)
  with check (church_id = current_setting('app.church_id', true)::uuid);

alter table group_leader enable row level security;
alter table group_leader force row level security;
create policy tenant_isolation on group_leader
  using (church_id = current_setting('app.church_id', true)::uuid)
  with check (church_id = current_setting('app.church_id', true)::uuid);

alter table person enable row level security;
alter table person force row level security;
create policy tenant_isolation on person
  using (church_id = current_setting('app.church_id', true)::uuid)
  with check (church_id = current_setting('app.church_id', true)::uuid);

alter table meeting enable row level security;
alter table meeting force row level security;
create policy tenant_isolation on meeting
  using (church_id = current_setting('app.church_id', true)::uuid)
  with check (church_id = current_setting('app.church_id', true)::uuid);

alter table attendance enable row level security;
alter table attendance force row level security;
create policy tenant_isolation on attendance
  using (church_id = current_setting('app.church_id', true)::uuid)
  with check (church_id = current_setting('app.church_id', true)::uuid);

alter table audit_log enable row level security;
alter table audit_log force row level security;
create policy tenant_isolation on audit_log
  using (church_id = current_setting('app.church_id', true)::uuid)
  with check (church_id = current_setting('app.church_id', true)::uuid);

-- Two lookups that happen before the church (and so app.church_id) is known
-- (doc 03 §7). SECURITY DEFINER runs them as the owning role, which created
-- these tables and isn't subject to FORCE ROW LEVEL SECURITY the way
-- app_user is, so they can see across tenants -- on purpose, and only
-- through this narrow, fixed-shape interface.
create function membership_for_user(p_user_id text)
returns table (church_id uuid, slug text, is_admin boolean)
language sql
security definer
set search_path = public
stable
as $$
  select cm.church_id, c.slug::text, cm.is_admin
  from church_membership cm
  join church c on c.id = cm.church_id
  where cm.user_id = p_user_id
    and cm.status = 'active';
$$;

revoke all on function membership_for_user(text) from public;
grant execute on function membership_for_user(text) to app_user;

create function meeting_church(p_meeting_id uuid)
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select church_id from meeting where id = p_meeting_id;
$$;

revoke all on function meeting_church(uuid) from public;
grant execute on function meeting_church(uuid) to app_user;
