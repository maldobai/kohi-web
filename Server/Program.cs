using Kohi.Web.Catalog;

var catalog = StudyCatalog.Create();

if (args is ["export", var destination])
{
    await CatalogExporter.WriteAsync(catalog, destination);
    return;
}

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.Use(async (context, next) =>
{
    context.Response.Headers.XContentTypeOptions = "nosniff";
    context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    await next();
});

app.UseDefaultFiles();
app.UseStaticFiles();

app.MapGet("/api/catalog.json", () => TypedResults.Ok(catalog));
app.MapGet("/health", () => TypedResults.Ok(new { status = "ready" }));

app.Run();
