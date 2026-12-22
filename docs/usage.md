# Using Kōhī

[Open the timer](https://maldobai.github.io/kohi-web/) · [Back to the project](../README.md)

## How to use it

- Choose **Classic Pomodoro**, **Deep work**, **Study mix** or **Quick reset**. Use **Routines** to create a sequence of up to 64 focus and break steps. You can repeat the routine or start each kind of step automatically.
- Click the countdown to change the current duration. Enter minutes, `mm:ss` or `hh:mm:ss`. Click the timeline to see the projected schedule and jump to a step.
- Start, pause, restart and skip both focus and break steps. The time left appears in the tab title. The top-right controls hide distractions, enter full screen where supported and open settings.
- Click the scene name to choose Auto, Day, Evening or Night. Auto changes at 6 am, 4 pm and 8 pm local time. Choose **Night + lo-fi** for night lighting and *Window Seat*. **Music** also offers *Blue Porcelain*. Built-in music follows the focus timer. Rain has a separate volume control and continues on breaks.
- Save a YouTube video or playlist URL under **Music**. Only **Open YouTube** navigates to YouTube. Playback there is independent of Kōhī.
- **History** shows the past week and exports the session log as JSON.

## Data and browser behavior

Tasks, the current timer, preferences, custom routines and up to 5,000 log entries are stored in local storage for this browser profile. Clearing site data removes them. The web app does not connect to a Mac library or sync across devices. Other pages on the same origin can access local storage. Avoid putting sensitive information in tasks.

There is no analytics script or account database. Like any web host, GitHub Pages receives requests for site files. The fonts, artwork and built-in tracks are served from the same site. Links open external services only when selected.

The timer uses a saved deadline. Reloading or returning to the tab reconciles the current step. A wake at least three seconds late leaves the next step ready to start. Browsers may suspend background tabs, delay chimes, or require another click to resume audio. Keep the tab open for live audio and alerts.
