using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Google.Apis.Auth;
using NextVersion.Api.Data.Entities;

namespace NextVersion.Api.Controllers;

[ApiController]
[Route("api/auth")]
[AutoValidateAntiforgeryToken]
public sealed class AuthController(
    UserManager<ApplicationUser> userManager,
    SignInManager<ApplicationUser> signInManager,
    IAntiforgery antiforgery,
    IConfiguration configuration) : ControllerBase
{
    [HttpGet("csrf")]
    [AllowAnonymous]
    [ProducesResponseType<CsrfTokenResponse>(StatusCodes.Status200OK)]
    public ActionResult<CsrfTokenResponse> GetCsrfToken()
    {
        Response.Headers.CacheControl = "no-store";

        var tokens = antiforgery.GetAndStoreTokens(HttpContext);
        var requestToken = tokens.RequestToken
            ?? throw new InvalidOperationException(
                "The antiforgery request token could not be generated.");

        return Ok(new CsrfTokenResponse(requestToken));
    }

    [HttpPost("register")]
    [AllowAnonymous]
    [ProducesResponseType<RegistrationResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<MessageResponse>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<RegistrationResponse>> Register(
        [FromBody] RegisterRequest request)
    {
        var email = request.Email.Trim();
        var user = new ApplicationUser
        {
            UserName = email,
            Email = email,
        };

        IdentityResult result;
        try
        {
            result = await userManager.CreateAsync(user, request.Password);
        }
        catch (DbUpdateException exception)
            when (IsDuplicateRegistrationConstraintViolation(exception))
        {
            return RegistrationProcessed();
        }

        if (!result.Succeeded)
        {
            if (result.Errors.Any(error =>
                    error.Code.StartsWith("Password", StringComparison.Ordinal)))
            {
                return BadRequest(
                    new MessageResponse("Password does not meet the password requirements."));
            }

            if (result.Errors.Any(error =>
                    error.Code is "DuplicateEmail" or "DuplicateUserName"))
            {
                return RegistrationProcessed();
            }

            return BadRequest(new MessageResponse(
                "Registration could not be completed with the supplied details."));
        }

        return RegistrationProcessed();
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [ProducesResponseType<CurrentUserResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<MessageResponse>(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<CurrentUserResponse>> Login(
        [FromBody] LoginRequest request)
    {
        var email = request.Email.Trim();
        var result = await signInManager.PasswordSignInAsync(
            email,
            request.Password,
            isPersistent: false,
            lockoutOnFailure: true);

        if (!result.Succeeded)
        {
            return Unauthorized(new MessageResponse("Invalid email or password."));
        }

        var user = await userManager.FindByEmailAsync(email);
        if (user is null)
        {
            await signInManager.SignOutAsync();
            return Unauthorized(new MessageResponse("Invalid email or password."));
        }

        return Ok(ToCurrentUserResponse(user));
    }

    [HttpPost("google")]
    [AllowAnonymous]
    [ProducesResponseType<CurrentUserResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<MessageResponse>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<MessageResponse>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<MessageResponse>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<ActionResult<CurrentUserResponse>> GoogleSignIn(
        [FromBody] GoogleSignInRequest request)
    {
        var clientId = configuration["Authentication:Google:ClientId"];
        if (string.IsNullOrWhiteSpace(clientId))
        {
            return StatusCode(
                StatusCodes.Status503ServiceUnavailable,
                new MessageResponse("Google sign-in is not configured."));
        }

        GoogleJsonWebSignature.Payload payload;
        try
        {
            payload = await GoogleJsonWebSignature.ValidateAsync(
                request.Credential,
                new GoogleJsonWebSignature.ValidationSettings
                {
                    Audience = [clientId],
                });
        }
        catch (InvalidJwtException)
        {
            return Unauthorized(new MessageResponse("The Google credential is invalid or expired."));
        }

        if (!string.Equals(payload.Nonce, request.Nonce, StringComparison.Ordinal) ||
            !payload.EmailVerified ||
            string.IsNullOrWhiteSpace(payload.Subject) ||
            string.IsNullOrWhiteSpace(payload.Email))
        {
            return Unauthorized(new MessageResponse("The Google credential could not be verified."));
        }

        var user = await userManager.FindByLoginAsync("Google", payload.Subject);
        if (user is null)
        {
            var email = payload.Email.Trim();
            var isGoogleAuthoritativeEmail =
                email.EndsWith("@gmail.com", StringComparison.OrdinalIgnoreCase) ||
                !string.IsNullOrWhiteSpace(payload.HostedDomain);
            user = await userManager.FindByEmailAsync(email);

            if (user is not null && !isGoogleAuthoritativeEmail)
            {
                return Conflict(new MessageResponse(
                    "An account with this email already exists. Sign in with email and password."));
            }

            if (user is null)
            {
                user = new ApplicationUser
                {
                    UserName = email,
                    Email = email,
                    EmailConfirmed = isGoogleAuthoritativeEmail,
                };

                var createResult = await userManager.CreateAsync(user);
                if (!createResult.Succeeded)
                {
                    return Conflict(new MessageResponse(
                        "A NextVersion account could not be created for this Google account."));
                }
            }
            else if (!user.EmailConfirmed)
            {
                user.EmailConfirmed = true;
                var updateResult = await userManager.UpdateAsync(user);
                if (!updateResult.Succeeded)
                {
                    return BadRequest(new MessageResponse(
                        "The Google account could not be connected."));
                }
            }

            var loginResult = await userManager.AddLoginAsync(
                user,
                new UserLoginInfo("Google", payload.Subject, "Google"));
            if (!loginResult.Succeeded)
            {
                return Conflict(new MessageResponse(
                    "This Google account is already connected to another user."));
            }
        }

        if (await userManager.IsLockedOutAsync(user))
        {
            return Unauthorized(new MessageResponse(
                "This account is temporarily locked. Please try again later."));
        }

        await signInManager.SignInAsync(user, isPersistent: false);
        return Ok(ToCurrentUserResponse(user));
    }

    [HttpPost("logout")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Logout()
    {
        await signInManager.SignOutAsync();
        return NoContent();
    }

    [HttpGet("me")]
    [Authorize]
    [ProducesResponseType<CurrentUserResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<CurrentUserResponse>> Me()
    {
        var user = await userManager.GetUserAsync(User);
        if (user is null)
        {
            return Unauthorized();
        }

        return Ok(ToCurrentUserResponse(user));
    }

    private static CurrentUserResponse ToCurrentUserResponse(ApplicationUser user) =>
        new(user.Id, user.Email, user.EmailConfirmed);

    private ActionResult<RegistrationResponse> RegistrationProcessed() =>
        Ok(new RegistrationResponse("Registration request processed."));

    private static bool IsDuplicateRegistrationConstraintViolation(
        DbUpdateException exception)
    {
        for (
            Exception? current = exception;
            current is not null;
            current = current.InnerException)
        {
            if (current is not SqlException sqlException)
            {
                continue;
            }

            foreach (SqlError error in sqlException.Errors)
            {
                if (error.Number is not (2601 or 2627))
                {
                    continue;
                }

                if (error.Message.Contains("EmailIndex", StringComparison.OrdinalIgnoreCase) ||
                    error.Message.Contains("UserNameIndex", StringComparison.OrdinalIgnoreCase))
                {
                    return true;
                }
            }
        }

        return false;
    }
}

public sealed class RegisterRequest
{
    [Required]
    [EmailAddress]
    [StringLength(256)]
    public string Email { get; init; } = string.Empty;

    [Required]
    [StringLength(128, MinimumLength = 12)]
    public string Password { get; init; } = string.Empty;
}

public sealed class LoginRequest
{
    [Required]
    [EmailAddress]
    [StringLength(256)]
    public string Email { get; init; } = string.Empty;

    [Required]
    [StringLength(128)]
    public string Password { get; init; } = string.Empty;
}

public sealed class GoogleSignInRequest
{
    [Required]
    [StringLength(8192, MinimumLength = 1)]
    public string Credential { get; init; } = string.Empty;

    [Required]
    [StringLength(256, MinimumLength = 1)]
    public string Nonce { get; init; } = string.Empty;
}

public sealed record CsrfTokenResponse(string RequestToken);

public sealed record RegistrationResponse(string Message);

public sealed record CurrentUserResponse(
    Guid UserId,
    string? Email,
    bool EmailConfirmed);

public sealed record MessageResponse(string Message);
