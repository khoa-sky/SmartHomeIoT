using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace SmartHome.Api.Migrations
{
    /// <inheritdoc />
    public partial class InitialPostgres : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Logs",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityAlwaysColumn),
                    Timestamp = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Category = table.Column<string>(type: "text", nullable: false),
                    Source = table.Column<string>(type: "text", nullable: false),
                    Message = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Logs", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Readings",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityAlwaysColumn),
                    Timestamp = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Temp = table.Column<double>(type: "double precision", nullable: false),
                    Hum = table.Column<double>(type: "double precision", nullable: false),
                    Soil = table.Column<int>(type: "integer", nullable: false),
                    Flame = table.Column<int>(type: "integer", nullable: false),
                    FireAlert = table.Column<bool>(type: "boolean", nullable: false),
                    Rain = table.Column<bool>(type: "boolean", nullable: false),
                    PumpOn = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Readings", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "State",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false),
                    TotalPumpRuns = table.Column<int>(type: "integer", nullable: false),
                    TotalPirDetections = table.Column<int>(type: "integer", nullable: false),
                    TotalRainEvents = table.Column<int>(type: "integer", nullable: false),
                    TotalFireAlerts = table.Column<int>(type: "integer", nullable: false),
                    LatestTelemetryJson = table.Column<string>(type: "jsonb", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_State", x => x.Id);
                    table.CheckConstraint("CK_State_Singleton", "\"Id\" = 1");
                });

            migrationBuilder.InsertData(
                table: "State",
                columns: new[] { "Id", "LatestTelemetryJson", "TotalFireAlerts", "TotalPirDetections", "TotalPumpRuns", "TotalRainEvents" },
                values: new object[] { 1, "{}", 0, 0, 0, 0 });

            migrationBuilder.CreateIndex(
                name: "IX_Logs_Category_Id",
                table: "Logs",
                columns: new[] { "Category", "Id" });

            migrationBuilder.CreateIndex(
                name: "IX_Readings_Timestamp",
                table: "Readings",
                column: "Timestamp");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Logs");

            migrationBuilder.DropTable(
                name: "Readings");

            migrationBuilder.DropTable(
                name: "State");
        }
    }
}
