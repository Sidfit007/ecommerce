using AutoMapper;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UserService.Data;

namespace UserService.Controllers;

[ApiController]
[Route("api/users")]
[Authorize]
public class UsersController(IUserRepository repo, IMapper mapper) : ControllerBase
{
    private bool CanAccess(int id) => User.IsInRole("Admin") || User.FindFirst("sub")?.Value == id.ToString();

    [HttpGet, Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAll() =>
        Ok(mapper.Map<List<UserResponse>>(await repo.GetAllAsync()));

    [HttpGet("me")]
    public Task<IActionResult> Me() => GetById(int.Parse(User.FindFirst("sub")!.Value));

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        if (!CanAccess(id)) return Forbid();
        var user = await repo.GetByIdAsync(id);
        return user is null ? NotFound() : Ok(mapper.Map<UserResponse>(user));
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, UpdateUserRequest req, IValidator<UpdateUserRequest> validator)
    {
        if (!CanAccess(id)) return Forbid();
        var result = await validator.ValidateAsync(req);
        if (!result.IsValid) return BadRequest(result.ToDictionary());

        var existing = await repo.GetByEmailAsync(req.Email);
        if (existing is not null && existing.Id != id)
            return Conflict(new { message = "Email already in use." });

        return await repo.UpdateAsync(id, req.FullName, req.Email) ? NoContent() : NotFound();
    }

    [HttpDelete("{id:int}"), Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id) =>
        await repo.DeleteAsync(id) ? NoContent() : NotFound();
}
