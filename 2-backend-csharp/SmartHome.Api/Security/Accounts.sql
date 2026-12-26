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
