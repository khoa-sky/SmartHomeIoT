using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using SmartHome.Api.Data;

namespace SmartHome.Api.Migrations;

[DbContext(typeof(SmartHomeDbContext))]
[Migration("20261226150100_LightingHistory")]
public sealed class LightingHistory : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) =>
        migrationBuilder.AddColumn<bool>("LightOn", "Readings", type: "boolean", nullable: true);
    protected override void Down(MigrationBuilder migrationBuilder) =>
        migrationBuilder.DropColumn("LightOn", "Readings");
}
