using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using SmartHome.Api.Data;

namespace SmartHome.Api.Migrations;

// Raw SQL tables, outside the EF tracking model, like the account store.
[DbContext(typeof(SmartHomeDbContext))]
[Migration("20261226130000_WebPush")]
public sealed class WebPush : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) => migrationBuilder.Sql("""
        create schema sora_push;
        create table sora_push.preferences (
            owner text primary key,
            fire boolean not null default true,
            offline boolean not null default true,
            online boolean not null default true
        );
        create table sora_push.subscriptions (
            id uuid primary key,
            owner text not null references sora_push.preferences(owner),
            session_id uuid not null,
            expires timestamptz not null,
            topic text not null,
            endpoint text not null unique,
            p256dh text not null,
            auth text not null
        );
        create index push_owner on sora_push.subscriptions(owner,session_id);
        create table sora_push.state (
            topic text primary key,
            last_seen timestamptz not null,
            fire boolean not null,
            offline boolean not null
        );
        """);

    protected override void Down(MigrationBuilder migrationBuilder) => migrationBuilder.Sql("""
        drop table sora_push.subscriptions, sora_push.preferences, sora_push.state;
        drop schema sora_push;
        """);
}
