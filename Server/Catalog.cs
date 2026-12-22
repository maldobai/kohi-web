namespace Kohi.Web;

public record Step(string Kind, string Name, int Seconds)
{
    public static Step Focus(int minutes, string name = "Focus") => new("focus", name, minutes * 60);
    public static Step Rest(int minutes, string name) => new("break", name, minutes * 60);
}

public record Routine(string Id, string Name, Step[] Steps, bool AutoFocus = false, bool AutoBreak = true,
    bool Repeat = false)
{
    public static Routine Classic()
    {
        var steps = new List<Step>();
        for (var i = 1; i <= 4; i++)
        {
            steps.Add(Step.Focus(25));
            steps.Add(i == 4 ? Step.Rest(15, "Long break") : Step.Rest(5, "Short break"));
        }
        return new("classic", "Classic Pomodoro", steps.ToArray());
    }
}

public record Scene(string Id, string Name);
public record Track(string Id, string Name, string Genre, string File);
public record LightingPeriod(int StartHour, string Light);

/// One catalog for the live API and the offline-capable static distribution.
/// Each visitor owns their clock and data. The API never receives personal state.
public record Catalog(int Version, Routine[] Routines, Scene[] Scenes, LightingPeriod[] Periods, Track[] Tracks)
{
    public static Catalog Create() => new(1,
        [
            Routine.Classic(),
            new("deep", "Deep work", [
                Step.Focus(50, "Deep work"), Step.Rest(10, "Walk"),
                Step.Focus(50, "Deep work"), Step.Rest(10, "Unwind")]),
            new("study", "Study mix", [
                Step.Focus(45, "Study"), Step.Rest(7, "Stretch"),
                Step.Focus(30, "Practice"), Step.Rest(15, "Walk")]),
            new("reset", "Quick reset", [Step.Focus(10, "Single task"), Step.Rest(2, "Breathe")])
        ],
        [new("loft", "High-rise"), new("garden", "Riverside"), new("jazz", "Jazz café")],
        [new(0, "night"), new(6, "day"), new(16, "evening"), new(20, "night")],
        [
            new("lofi", "Window Seat", "Lo-fi", "WindowSeat.m4a"),
            new("jazz", "Blue Porcelain", "Café jazz", "BluePorcelain.m4a")
        ]);
}
