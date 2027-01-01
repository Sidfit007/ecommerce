using Dapper;
using Microsoft.Data.SqlClient;

namespace UserService.Data;

// Creates the database, table and admin user on first run.
public static class DbInitializer
{
    public static async Task InitAsync(IConfiguration config)
    {
        var cs = new SqlConnectionStringBuilder(config.GetConnectionString("Default"));
        var dbName = cs.InitialCatalog;

        var master = new SqlConnectionStringBuilder(cs.ConnectionString) { InitialCatalog = "master" };
        using (var db = new SqlConnection(master.ConnectionString))
            await db.ExecuteAsync($"IF DB_ID('{dbName}') IS NULL CREATE DATABASE [{dbName}]");

        using var app = new SqlConnection(cs.ConnectionString);
        await app.ExecuteAsync(
            @"IF OBJECT_ID('Users') IS NULL
              CREATE TABLE Users (
                Id INT IDENTITY PRIMARY KEY,
                FullName NVARCHAR(100) NOT NULL,
                Email NVARCHAR(200) NOT NULL UNIQUE,
                PasswordHash NVARCHAR(200) NOT NULL,
                Role NVARCHAR(20) NOT NULL DEFAULT 'Customer',
                CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME())");

        var email = config["Seed:AdminEmail"];
        var hash = BCrypt.Net.BCrypt.HashPassword(config["Seed:AdminPassword"]);
        await app.ExecuteAsync(
            @"IF NOT EXISTS (SELECT 1 FROM Users WHERE Email = @email)
              INSERT INTO Users (FullName, Email, PasswordHash, Role)
              VALUES ('Admin', @email, @hash, 'Admin')", new { email, hash });
    }
}
