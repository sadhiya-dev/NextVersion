using NextVersion.Api.Extensions;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddApiServices(builder.Configuration, builder.Environment);

var app = builder.Build();

app.UseHttpsRedirection();
app.UseRouting();
app.UseApiDefaults();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
