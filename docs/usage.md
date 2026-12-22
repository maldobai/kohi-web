# Using Kōhī

[Open the timer](https://maldobai.github.io/kohi-web/) · [Back to the project](../README.md)

## Start a routine

Choose **Classic Pomodoro**, **Deep work**, **Study mix** or **Quick reset**. Use **Routines** to create up to 64 focus and break steps. Auto-start and repeat can be set independently. The clock in the browser tab stays visible when you switch to another tab.

### Change the remaining time

While a step is running or paused, use **−5** or **+5** beside the clock. Click the digits for one-, five- and ten-minute adjustments. These apply immediately to the current focus block or break.

For example, 18 minutes into a 50-minute block, adding five minutes gives you 37 minutes left. Subtracting ten then leaves 27. Your history still counts 18 minutes if you stop there. Adjustments that would leave no time or exceed the 24-hour limit are disabled.

To set the total length explicitly, enter minutes, `mm:ss` or `hh:mm:ss` and click **Set duration**. Your saved routine stays unchanged. Click the timeline to see the new finish estimate or jump to a step.

## Change the scenery

Click the scene name to pick a room or landscape. December starts new visitors in the Christmas cabin. Returning visitors keep their chosen scene.

- **Auto** changes at 6 am, 4 pm and 8 pm local time. You can lock any scene to day, evening or night. Brightness changes only the illustration.
- **Christmas night** sets the cabin at night with snow, fireplace sound and *December Waltz*. **Night + lo-fi** keeps the current scene and pairs night lighting with *Window Seat*.
- **Rain** and **Snow** replace one another. **Fire** can stay on with either, or on its own. Adjust the rain and fireplace volume in the scene picker. Reduced Motion keeps the weather still.

## Look around

Drag across empty scenery or use the compass to enter a 360° view. The camera rotates from a fixed viewpoint. The panoramas are separately illustrated, so a few objects can differ from the still view.

| Action | Mouse or touch | Keyboard |
| --- | --- | --- |
| Turn or tilt | Drag the background | Arrow keys |
| Zoom | Scroll or use the − and + buttons | − or + |
| Reset the camera | Reset view | Home |
| Return to the normal layout | Close button | Escape |
| Move the timer | Drag the grip above the clock | Focus the grip and press the arrow keys |
| Center the timer | Double-click the grip | Home or Enter with the grip focused |

The eye button hides or reveals the timer in panorama mode. The session keeps running. The browser uses a scrolling panorama if WebGL is unavailable.

## Music and history

**Focus mixes** plays while you focus and pauses during breaks. Choose any track, then switch between repeating one track and playing through the collection. Previous and next change the music without changing the timer. Rain and fireplace sounds continue independently.

**Artist picks** links to recordings on YouTube. A play icon offers a visible embedded player. The arrow always opens the official link in another tab. You can also paste a video or playlist link. **Save link** stores it in this browser. **Show video** loads YouTube and switches off the built-in music. Use the arrow if your region or browser restricts the embed. YouTube playback is independent of focus and breaks.

**History** shows the past seven days and exports the session log as JSON.

## Data and browser behavior

Tasks, the current timer, preferences, custom routines and up to 5,000 log entries are stored in local storage for this browser profile. Clearing site data removes them. The web app does not connect to a Mac library or sync across devices. Other pages on the same origin can access local storage. Avoid putting sensitive information in tasks.

There is no analytics script or account database. Like any web host, GitHub Pages receives requests for site files. The fonts, artwork and built-in tracks are served from the same site. Selecting a video or opening a YouTube link connects to YouTube. Saving a link or reading the artist list does not contact YouTube.

The timer uses a saved deadline. Reloading or returning to the tab reconciles the current step. A wake at least three seconds late leaves the next step ready to start. Browsers may suspend background tabs, delay chimes, or require another click to resume audio. Keep the tab open for live audio and alerts.
