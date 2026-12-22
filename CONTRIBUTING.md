# Contributing to Kōhī

Start with the [architecture walkthrough](docs/architecture.md) or [run the project](README.md#run-locally).

## Development

Use Bash, Node.js from [`.nvmrc`](.nvmrc), npm and the .NET 10 SDK. Run commands from the repository root.

```sh
bash build.sh
npm --prefix client start
```

The build writes the public catalog to `client/generated/catalog.json`. To refresh it after editing the [C# presets](Server/Catalog/StudyCatalog.cs), run the following command.

```sh
dotnet run --project Server -- export "$PWD/client/generated/catalog.json"
```

## Checks

| Command | What it checks |
| --- | --- |
| `npm --prefix client test` | Timer behavior, media catalog, storage validation, history and link parsing |
| `npm --prefix client run format:check` | TypeScript, Angular templates, styles and tests |
| `dotnet format Server/Kohi.Web.csproj --no-restore --verify-no-changes` | C# formatting after the first build |
| `bash build.sh --server` | Production Angular build, unit tests and the self-hosted app in `out/` |
| `KOHI_CHROME=chrome bash scripts/check-browser.sh` | Packaged app in an isolated Chrome profile, using an available loopback port |

Run the server build before the browser check. The script starts and stops its own server. Set `KOHI_PORT=5298` if port 5201 is in use. Without Google Chrome, run `npx playwright install chromium` from `client/`, then omit `KOHI_CHROME` when running the script from the repository root.

Run `npm --prefix client run format` to apply the repository’s Prettier rules. Screenshots are written to the ignored `client/test-results/` directory.

## Pull requests

Explain the behavior you changed and how you tested it. For a timer change, add a case with explicit timestamps. For UI changes, check a phone layout and a desktop layout. Use an empty test profile for screenshots so personal tasks stay private.

[Pull request checks](.github/workflows/checks.yml) run with read-only repository access. The [Pages workflow](.github/workflows/pages.yml) is separate. A maintainer launches it manually from **Actions → Publish Kōhī → Run workflow** on `main`. The static build output is `client/dist/kohi/browser/`.
