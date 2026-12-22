using System.Text.Json;
using Kohi.Web;

var catalog = Catalog.Create();
if (args is ["export", var destination])
{
    var path = Path.GetFullPath(destination);
    Directory.CreateDirectory(Path.GetDirectoryName(path)!);
    await File.WriteAllBytesAsync(path, JsonSerializer.SerializeToUtf8Bytes(catalog, JsonSerializerOptions.Web));
    Console.WriteLine($"Generated {catalog.Routines.Length} routines and {catalog.Scenes.Length} scenes in {path}");
    return;
}

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.Use(async (context, next) => {
    context.Response.Headers.XContentTypeOptions = "nosniff";
    context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    await next();
});
app.MapGet("/api/catalog.json", () => TypedResults.Ok(catalog));
app.MapGet("/health", () => TypedResults.Ok(new { status = "ready" }));
app.UseDefaultFiles();
app.UseStaticFiles();
app.Run();
