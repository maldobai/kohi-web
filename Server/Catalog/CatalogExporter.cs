using System.Text.Json;

namespace Kohi.Web.Catalog;

internal static class CatalogExporter
{
    public static async Task WriteAsync(StudyCatalog catalog, string destination)
    {
        var path = Path.GetFullPath(destination);
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);

        // Match the web defaults used by the minimal API, including camelCase names.
        var json = JsonSerializer.SerializeToUtf8Bytes(catalog, JsonSerializerOptions.Web);
        await File.WriteAllBytesAsync(path, json);
        Console.WriteLine($"Generated {catalog.Routines.Length} routines and {catalog.Scenes.Length} scenes in {path}");
    }
}
