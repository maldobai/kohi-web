namespace Kohi.Web.Catalog;

public sealed record Track(string Id, string Name, string Genre, string File);
public sealed record ListeningPick(
    string Artist,
    string Title,
    string VideoId,
    bool OfferPlayer = false,
    string? PlaylistId = null,
    int? Index = null);

public static class MusicLibrary
{
    public static Track[] Instrumentals() =>
    [
        new("lofi", "Window Seat", "Lo-fi", "WindowSeat.m4a"),
        new("postcard", "Lake Letters", "Lo-fi", "LakeLetters.m4a"),
        new("jazz", "Blue Porcelain", "Café jazz", "BluePorcelain.m4a"),
        new("afterhours", "Last Table", "Café jazz", "LastTable.m4a"),
        new("cedar", "Velvet Steps", "Bossa nova", "VelvetSteps.m4a"),
        new("timber", "December Waltz", "Holiday jazz", "DecemberWaltz.m4a"),
        new("terminal", "Glass Terminal", "Coding", "GlassTerminal.m4a"),
        new("aurora", "Slow Orbit", "Ambient", "SlowOrbit.m4a")
    ];

    // The artist recordings remain on YouTube. No third-party request is needed to list them.
    public static ListeningPick[] YouTube() =>
    [
        new("Productivity FM", "Coding playlist", "FEm4U3Uq8U4",
            OfferPlayer: true, PlaylistId: "PLF9IyuDzfXyw11a13RP0hNulvP5nh-LYc", Index: 2),
        new("Dean Martin", "Let It Snow! Let It Snow! Let It Snow!", "2TA3IKH8Y5c", OfferPlayer: true),
        new("Dean Martin", "Everybody Loves Somebody", "z-2_OstpR5c", OfferPlayer: true),
        new("Dean Martin", "That’s Amore", "yHEojamzcTE"),
        new("Dean Martin", "Sway", "ZmUdd8G0ToA"),
        new("Dean Martin", "Ain’t That a Kick in the Head", "1ERI1GoZ4NA"),
        new("Nat King Cole", "The Christmas Song", "wKhRnZZ0cJI"),
        new("Vince Guaraldi Trio", "Christmas Time Is Here", "YvI_FNrczzQ"),
        new("Ella Fitzgerald & Louis Armstrong", "Cheek to Cheek", "20iOlPwz0J0"),
        new("Frank Sinatra & Count Basie", "Fly Me to the Moon", "JYuyWrkwpok"),
        new("Chet Baker", "I Fall in Love Too Easily", "_ZRJrAHprBM"),
        new("Bill Evans Trio", "Waltz for Debby", "89azFhwXzUo")
    ];
}
