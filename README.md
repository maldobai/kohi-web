# Kōhī

**[Try the live timer](https://maldobai.github.io/kohi-web/)** · [User guide](docs/usage.md) · [Code walkthrough](docs/architecture.md) · [Contributing](CONTRIBUTING.md)

Kōhī is a free focus timer for people who want to change their study plan as they go. Build a routine, skip a focus block or a break, and see the new finish time immediately. The history records how much time you actually worked.

[![Kōhī showing a 25-minute focus block, the next break and a sunset over the city](docs/focus.png)](https://maldobai.github.io/kohi-web/)

## How it works

**Angular 22 and TypeScript** run the timer in the browser. A running step stores its deadline. When a suspended tab wakes up, Kōhī calculates how much time is left and records at most one completed step. The [timer engine](client/src/app/domain/timer.ts) takes an explicit timestamp so tests can cover those cases without waiting for a real countdown.

**C# and .NET 10** define the [four presets, scene lighting and audio catalog](Server/Catalog/StudyCatalog.cs). The GitHub Pages build exports that catalog as JSON. The optional ASP.NET Core host serves the same data at `GET /api/catalog.json`. Both versions use the same Angular app.

**Browser storage** keeps routines, tasks, settings and history in the current browser profile. A second tab can follow the same timer. No account is required, and session data stays out of the API. See [storage and browser limits](docs/usage.md#data-and-browser-behavior).

## Run locally

Use the [.nvmrc](.nvmrc) version of Node.js, npm, the .NET 10 SDK and Bash. Run the following commands from the repository root.

```sh
bash build.sh --server
cd out
dotnet Kohi.Web.dll --urls http://127.0.0.1:5201
```

Open [localhost:5201](http://127.0.0.1:5201/). The build installs locked dependencies, generates the catalog, runs unit tests and compiles the UI. For frontend development, run `npm --prefix client start` from the repository root after the first build.

## Where to start reading

| Question | Code |
| --- | --- |
| What happens when someone skips a step? | [Focus controls](client/src/app/features/focus/focus-timer.html) → [Session store](client/src/app/core/session-store.ts) → [Timer rules](client/src/app/domain/timer.ts) |
| How does editing a routine preserve the original preset? | [Routine drafts](client/src/app/features/routines/routine-draft.ts) and [library tests](client/tests/library.test.ts) |
| What changes between GitHub Pages and self-hosting? | [C# entry point](Server/Program.cs), [catalog exporter](Server/Catalog/CatalogExporter.cs) and [build script](build.sh) |
| How do you check a change? | [Test instructions](CONTRIBUTING.md#checks) and [browser scenarios](client/tests/browser.mjs) |

## License and credits

[MIT](LICENSE). The nine illustrations and cup icon were created for Kōhī with OpenAI image generation. The two instrumental pieces and ambient rain were synthesized for Kōhī without third-party samples. The project uses Inter and DM Serif Display under the SIL Open Font License, and Lucide icons. The build includes the font and dependency license notices.
