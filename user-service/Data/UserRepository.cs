using Dapper;
using Microsoft.Data.SqlClient;

namespace UserService.Data;

public interface IUserRepository
{
    Task<IEnumerable<User>> GetAllAsync();
    Task<User?> GetByIdAsync(int id);
    Task<User?> GetByEmailAsync(string email);
    Task<User> CreateAsync(User user);
    Task<bool> UpdateAsync(int id, string fullName, string email);
    Task<bool> DeleteAsync(int id);
}

public class UserRepository(IConfiguration config) : IUserRepository
{
    private SqlConnection Open() => new(config.GetConnectionString("Default"));

    public async Task<IEnumerable<User>> GetAllAsync()
    {
        using var db = Open();
        return await db.QueryAsync<User>("SELECT * FROM Users ORDER BY Id");
    }

    public async Task<User?> GetByIdAsync(int id)
    {
        using var db = Open();
        return await db.QuerySingleOrDefaultAsync<User>("SELECT * FROM Users WHERE Id = @id", new { id });
    }

    public async Task<User?> GetByEmailAsync(string email)
    {
        using var db = Open();
        return await db.QuerySingleOrDefaultAsync<User>("SELECT * FROM Users WHERE Email = @email", new { email });
    }

    public async Task<User> CreateAsync(User user)
    {
        using var db = Open();
        return await db.QuerySingleAsync<User>(
            @"INSERT INTO Users (FullName, Email, PasswordHash, Role)
              OUTPUT INSERTED.*
              VALUES (@FullName, @Email, @PasswordHash, @Role)", user);
    }

    public async Task<bool> UpdateAsync(int id, string fullName, string email)
    {
        using var db = Open();
        return await db.ExecuteAsync(
            "UPDATE Users SET FullName = @fullName, Email = @email WHERE Id = @id",
            new { id, fullName, email }) > 0;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        using var db = Open();
        return await db.ExecuteAsync("DELETE FROM Users WHERE Id = @id", new { id }) > 0;
    }
}
