namespace Kohi.Web.Catalog;

public sealed record Scene(string Id, string Name, string Collection);
public sealed record LightingPeriod(int StartHour, string Light);

/// <summary>Shared public data for the static site and the ASP.NET Core API.</summary>
public sealed record StudyCatalog(
    int Version,
    Routine[] Routines,
    Scene[] Scenes,
    LightingPeriod[] Periods,
    Track[] Tracks,
    ListeningPick[] Picks)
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
            new("winter", "Christmas cabin", "Indoors"),
            new("loft", "Sky camper", "Indoors"),
            new("garden", "Greenhouse", "Indoors"),
            new("jazz", "Jazz café", "Indoors"),
            new("lake", "Alpine lake", "Outdoors"),
            new("valley", "Valley road", "Outdoors"),
            new("stop", "Forest stop", "Outdoors"),
            new("pond", "Mirror pond", "Outdoors")
        ],
        // The browser uses the last period that has started in local time.
        Periods:
        [
            new(0, "night"),
            new(6, "day"),
            new(16, "evening"),
            new(20, "night")
        ],
        Tracks: MusicLibrary.Instrumentals(),
        Picks: MusicLibrary.YouTube());
}
