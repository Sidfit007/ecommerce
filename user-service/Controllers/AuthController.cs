using System.Security.Claims;
using System.Text;
using AutoMapper;
using FluentValidation;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using UserService.Data;

namespace UserService.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(IUserRepository repo, IMapper mapper, IConfiguration config) : ControllerBase
{
    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterRequest req, IValidator<RegisterRequest> validator)
    {
        var result = await validator.ValidateAsync(req);
        if (!result.IsValid) return BadRequest(result.ToDictionary());

        if (await repo.GetByEmailAsync(req.Email) is not null)
            return Conflict(new { message = "Email already registered." });

        var user = await repo.CreateAsync(new User
        {
            FullName = req.FullName,
            Email = req.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password)
        });
        return StatusCode(201, mapper.Map<UserResponse>(user));
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest req, IValidator<LoginRequest> validator)
    {
        var result = await validator.ValidateAsync(req);
        if (!result.IsValid) return BadRequest(result.ToDictionary());

        var user = await repo.GetByEmailAsync(req.Email);
        if (user is null || !BCrypt.Net.BCrypt.Verify(req.Password, user.PasswordHash))
            return Unauthorized(new { message = "Invalid email or password." });

        return Ok(new AuthResponse(CreateToken(user), mapper.Map<UserResponse>(user)));
    }

    private string CreateToken(User user)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["Jwt:Key"]!));
        return new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Issuer = config["Jwt:Issuer"],
            Audience = config["Jwt:Audience"],
            Expires = DateTime.UtcNow.AddMinutes(config.GetValue<int>("Jwt:ExpiryMinutes")),
            Subject = new ClaimsIdentity(
            [
                new Claim("sub", user.Id.ToString()),
                new Claim("email", user.Email),
                new Claim("role", user.Role)
            ]),
            SigningCredentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256)
        });
    }
}
