create schema if not exists access_v2;
create table if not exists access_v2.accounts(
 role text primary key check(role in ('admin','user')),
 username text unique not null, display_name text not null, email text unique not null,
 password_hash text not null, locked boolean not null default false,
 temporary_until timestamptz, last_step bigint not null default -1,
 failures int not null default 0, retry_after timestamptz);
create table if not exists access_v2.devices(
 id uuid primary key, role text not null references access_v2.accounts,
 proof text unique not null, label text not null, last_seen timestamptz default now(),
 revoked boolean not null default false);
create table if not exists access_v2.sessions(
 id uuid primary key, device uuid not null references access_v2.devices,
 refresh_hash text unique, expires timestamptz not null, revoked boolean not null default false);
create table if not exists access_v2.requests(
 id uuid primary key, proof text unique not null, code text not null, label text not null,
 created timestamptz default now(), expires timestamptz not null, status text not null);
create table if not exists access_v2.recovery(
 role text not null references access_v2.accounts, purpose text not null, digest text not null,
 expires timestamptz not null, attempts int default 0, destination text, primary key(role,purpose));
create table if not exists access_v2.audit(
 id bigint generated always as identity primary key, at timestamptz default now(),
 actor text not null, action text not null, target text not null, result text not null);
create index if not exists session_device_idx on access_v2.sessions(device);

-- The original role PK is a stable account key referenced by devices and recovery.
-- Keep both legacy keys and assign a random UUID to each new member.
alter table access_v2.accounts add column if not exists approved boolean not null default true;
alter table access_v2.accounts alter column email drop not null;
alter table access_v2.accounts drop constraint if exists accounts_role_check;
alter table access_v2.accounts add constraint accounts_role_check check
 (role in ('admin','user') or role ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$');

-- Resolve pre-existing duplicate sessions once. Preserve a valid remembered
-- session first, otherwise the most recent unexpired temporary session.
do $$
begin
 if to_regclass('access_v2.one_session_per_device') is null then
   with ranked as (
     select id, row_number() over(partition by device order by
       (expires>now()) desc, (refresh_hash is not null) desc, expires desc, id) as position
     from access_v2.sessions where not revoked
   )
   update access_v2.sessions s set revoked=true, refresh_hash=null
   from ranked r where s.id=r.id and r.position>1;
   create unique index one_session_per_device on access_v2.sessions(device) where not revoked;
 end if;
end $$;
