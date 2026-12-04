using Microsoft.EntityFrameworkCore;

namespace SmartHome.Api.Data;

public static class StorageRegistration
{
    public static IServiceCollection AddSmartHomeStorage(this IServiceCollection services, IConfiguration configuration)
    {
        var provider = configuration["Storage:Provider"];
        if (string.Equals(provider, "Postgres", StringComparison.OrdinalIgnoreCase))
        {
            var connection = configuration.GetConnectionString("SmartHome");
            if (string.IsNullOrWhiteSpace(connection))
                throw new InvalidOperationException("Postgres requires ConnectionStrings:SmartHome.");
            services.AddDbContextFactory<SmartHomeDbContext>(options => options.UseNpgsql(connection));
            services.AddSingleton(sp => new SmartHomeRepository(sp.GetRequiredService<IDbContextFactory<SmartHomeDbContext>>()));
        }
        else if (string.Equals(provider, "Json", StringComparison.OrdinalIgnoreCase))
            services.AddSingleton(sp => new SmartHomeRepository(sp.GetRequiredService<IWebHostEnvironment>()));
        else
            throw new InvalidOperationException("Storage:Provider must explicitly be Postgres or Json.");
        return services;
    }

    public static void InitializeSmartHomeStorage(this IServiceProvider services)
    {
        var factory = services.GetService<IDbContextFactory<SmartHomeDbContext>>();
        if (factory is not null)
        {
            using var db = factory.CreateDbContext();
            db.Database.Migrate();
        }
        // Fail before MQTT hosted services start. Never fall back on a database error.
        services.GetRequiredService<SmartHomeRepository>();
    }
}
