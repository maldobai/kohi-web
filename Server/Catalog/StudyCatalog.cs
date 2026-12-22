namespace Kohi.Web.Catalog;

public sealed record Scene(string Id, string Name);
public sealed record Track(string Id, string Name, string Genre, string File);
public sealed record LightingPeriod(int StartHour, string Light);

/// <summary>Shared public data for the static site and the ASP.NET Core API.</summary>
public sealed record StudyCatalog(
    int Version,
    Routine[] Routines,
    Scene[] Scenes,
    LightingPeriod[] Periods,
    Track[] Tracks)
{
    public static StudyCatalog Create() => new(
        Version: 1,
        Routines:
        [
            Routine.ClassicPomodoro(),
            new Routine("deep", "Deep work",
            [
                Step.Focus(50, "Deep work"),
                Step.Break(10, "Walk"),
                Step.Focus(50, "Deep work"),
                Step.Break(10, "Unwind")
            ]),
            new Routine("study", "Study mix",
            [
                Step.Focus(45, "Study"),
                Step.Break(7, "Stretch"),
                Step.Focus(30, "Practice"),
                Step.Break(15, "Walk")
            ]),
            new Routine("reset", "Quick reset",
            [
                Step.Focus(10, "Single task"),
                Step.Break(2, "Breathe")
            ])
        ],
        Scenes:
        [
            new("loft", "High-rise"),
            new("garden", "Riverside"),
            new("jazz", "Jazz café")
        ],
        // The browser uses the last period that has started in local time.
        Periods:
        [
            new(0, "night"),
            new(6, "day"),
            new(16, "evening"),
            new(20, "night")
        ],
        Tracks:
        [
            new("lofi", "Window Seat", "Lo-fi", "WindowSeat.m4a"),
            new("jazz", "Blue Porcelain", "Café jazz", "BluePorcelain.m4a")
        ]);
}
