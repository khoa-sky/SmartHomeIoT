using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using SmartHome.Api.Data.Entities;

namespace SmartHome.Api.Data;

public class SmartHomeDbContext(DbContextOptions<SmartHomeDbContext> options) : DbContext(options)
{
    public DbSet<SensorReading> Readings => Set<SensorReading>();
    public DbSet<EventLog> Logs => Set<EventLog>();
    public DbSet<RepositoryState> State => Set<RepositoryState>();
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<SensorReading>().Property(x => x.Id).UseIdentityAlwaysColumn();
        modelBuilder.Entity<EventLog>().Property(x => x.Id).UseIdentityAlwaysColumn();
        modelBuilder.Entity<SensorReading>().HasIndex(x => x.Timestamp);
        modelBuilder.Entity<EventLog>().HasIndex(x => new { x.Category, x.Id });
        modelBuilder.Entity<RepositoryState>(entity =>
        {
            entity.ToTable("State", table => table.HasCheckConstraint("CK_State_Singleton", "\"Id\" = 1"));
            entity.Property(x => x.Id).ValueGeneratedNever();
            entity.Property(x => x.LatestTelemetryJson).HasColumnType("jsonb");
            entity.HasData(new RepositoryState());
        });
    }
}

public class SmartHomeDesignTimeFactory : IDesignTimeDbContextFactory<SmartHomeDbContext>
{
    public SmartHomeDbContext CreateDbContext(string[] args) => new(
        new DbContextOptionsBuilder<SmartHomeDbContext>().UseNpgsql(
            Environment.GetEnvironmentVariable("ConnectionStrings__SmartHome")
            ?? "Host=localhost;Port=5433;Database=smarthome;Username=smarthome").Options);
}
