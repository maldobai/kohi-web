# Kōhī for the web

[Open Kōhī](https://maldobai.github.io/kohi-web/) · Free, open-source focus timer · [MIT](LICENSE)

Study in a high-rise, beside a river, or in a jazz café. Each illustrated room follows the local clock or stays at your chosen time of day. Turn on rain, set a goal and start a focus block. No sign-in is required.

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

The timer uses a saved deadline. Reloading or returning to the tab reconciles the current step. A wake more than three seconds late leaves the next step ready to start. Browsers may suspend background tabs, delay chimes, or require another click to resume audio. Keep the tab open for live audio and alerts.

## Run locally

Use Node 24.15 or newer in the 24.x line, npm, and the .NET 10 SDK. The tested Node version is in [`.nvmrc`](.nvmrc). Run these commands from the repository root in Bash.

```sh
bash build.sh --server
cd out
dotnet Kohi.Web.dll --urls http://127.0.0.1:5201
```

Visit [localhost](http://127.0.0.1:5201/). The ASP.NET Core host serves Angular and provides `GET /api/catalog.json` and `GET /health`. There are no connection strings, API keys, database migrations or external accounts to configure.

For live frontend development, run `bash build.sh` once, then run `npm --prefix client start`. After editing [Catalog.cs](Server/Catalog.cs), regenerate the catalog by running the build again.

## Architecture and tests

The .NET catalog defines the presets, lighting schedule and media choices. The same C# code exports the read-only JSON for static hosting and supplies the live API when self-hosted. Angular 22 handles the countdown, audio, history and customization. A timer continues without a network round trip.

`bash build.sh` restores locked packages, generates the catalog, runs the timer tests and builds the optimized static site in `client/dist/kohi/browser`. For the browser checks, start the local server above, then use another terminal with Chrome installed.

```sh
cd client
KOHI_CHROME=chrome npm run test:browser
```

Alternatively install Playwright's own Chromium with `npx playwright install chromium` and omit `KOHI_CHROME`. Use `KOHI_URL` to test another deployment. The test uses an isolated browser context and keeps screenshots under the ignored `client/test-results` directory.

## Publish

The public site uses GitHub Pages. The [workflow](.github/workflows/pages.yml) runs only on manual dispatch from **Actions → Publish Kōhī → Run workflow**. Publish from `main`. For a fork, choose GitHub Actions as the Pages source first. The site uses relative URLs for project subpaths. The static deployment has no always-on server.

## Credits

The nine illustrations and cup icon were created for Kōhī with OpenAI image generation. The two instrumental pieces and ambient rain were synthesized for Kōhī without third-party samples. The project uses Inter and DM Serif Display under the SIL Open Font License, and Lucide icons. The build includes the font and dependency license notices.
