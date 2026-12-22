namespace Kohi.Web.Catalog;

public sealed record Step(string Kind, string Name, int Seconds)
{
    public static Step Focus(int minutes, string name = "Focus") =>
        new("focus", name, minutes * 60);

    public static Step Break(int minutes, string name) =>
        new("break", name, minutes * 60);
}

public sealed record Routine(
    string Id,
    string Name,
    Step[] Steps,
    bool AutoFocus = false,
    bool AutoBreak = true,
    bool Repeat = false)
{
    public static Routine ClassicPomodoro()
    {
        const int rounds = 4;
        var steps = new List<Step>();

        for (var round = 1; round <= rounds; round++)
        {
            steps.Add(Step.Focus(25));
            steps.Add(round == rounds
                ? Step.Break(15, "Long break")
                : Step.Break(5, "Short break"));
        }

        return new Routine("classic", "Classic Pomodoro", steps.ToArray());
    }
}
