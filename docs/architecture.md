# How a session works

[Back to the project](../README.md) · [Running the checks](../CONTRIBUTING.md#checks)

## Follow one skip

Suppose you start a 25-minute focus block, work for eight minutes, pause for two minutes and skip. The history should show eight minutes of work, zero completed blocks and one skipped step. The default routine starts a five-minute break.

1. [FocusTimer](../client/src/app/features/focus/focus-timer.html) sends `skip` to the [session store](../client/src/app/core/session-store.ts). The button has no scheduling logic.
2. [transition](../client/src/app/domain/timer.ts) receives the current clock, the command and a timestamp. It checks the deadline first. A simultaneous click and deadline completes the current step once. Otherwise the engine subtracts the remaining time from the step duration, records the outcome and prepares the next step.
3. The store saves the next clock and optional history entry together. [BrowserLibrary](../client/src/app/core/browser-library.ts) serializes this snapshot under `kohi.web.v1`. [Playback](../client/src/app/core/playback.ts) pauses the score for the break and leaves rain independent.
4. The [schedule](../client/src/app/features/schedule/schedule-bar.ts) derives the projected end from the updated clock. The [history view](../client/src/app/features/history/history-panel.ts) derives daily totals from the log.

The [timer tests](../client/tests/timer.test.ts) exercise these transitions with fixed timestamps. Durations and log totals are in seconds. Deadlines and remaining time on the clock use milliseconds.

## Where code belongs

| Directory | Responsibility |
| --- | --- |
| [domain](../client/src/app/domain) | Plain TypeScript for transitions, validation, date calculations and reporting. No Angular components or browser storage. |
| [core](../client/src/app/core) | Angular session state and access to browser storage, audio and the public catalog. |
| [features](../client/src/app/features) | Each screen owns its markup, interactions and feature-specific styles. Form drafts stay here until saved. |
| [dialogs](../client/src/app/dialogs) | The active panel, focus management and confirmation before switching an active routine. |
| [shared](../client/src/app/shared) | Reused icons and the step track used by the schedule and routine previews. |
| [Server/Catalog](../Server/Catalog) | C# records, preset definitions and static export. |

## One catalog, two hosts

```mermaid
flowchart LR
    C[StudyCatalog] --> E[Build-time exporter]
    E --> P[GitHub Pages JSON]
    C --> A[ASP.NET Core API]
    P --> U[Angular app]
    A --> U
    U --> S[Session store]
    S --> T[Timer engine]
    S --> B[Browser storage]
    S --> M[Audio playback]
```

On startup, [loadCatalog](../client/src/app/core/catalog.ts) reads a relative URL. The same client works at a project subpath or the root of a server. After loading, a timer action needs no server call. The [browser suite](../client/tests/browser.mjs) compares the HTTP response with the C# export.

## Recovery and limitations

- The countdown uses a deadline so a slow tab cannot stretch a focus block. If it wakes three seconds or more after the deadline, the engine records that step and waits for the next manual start.
- An unreadable saved snapshot puts the app in temporary mode. This avoids replacing the existing data with empty defaults.
- Storage events update other tabs. Concurrent edits use the last saved snapshot. This is local browser state, with no cross-device reconciliation.

## Environments and playback

- [ViewControls](../client/src/app/features/environment/view-controls.ts) keeps camera angles and zoom in the current tab. Turning the camera never writes a timer snapshot. [PanoramaRenderer](../client/src/app/features/environment/panorama-renderer.ts) maps viewing rays to a wraparound texture. The GPU draws on demand. The fallback pans a strip when WebGL 2 is unavailable.
- [Window projection](../client/src/app/domain/window-projection.ts) maps the outdoor parts of an indoor illustration back to screen coordinates. This keeps rain and snow behind the glass as you turn or tilt. The ordinary view uses the original still image without downloading a panorama.
- The [Liqui adapter](../client/src/app/shared/liquid-glass.ts) builds a rounded-edge map when a surface changes size and uses the official filter registry. Angular owns the components. Liqui's npm package declares React peers, so the optical code loads separately from the initial Angular bundle. CSS provides the frosted fallback.
- [MusicLibrary](../Server/Catalog/MusicLibrary.cs) keeps local tracks separate from public listening links. [Playback](../client/src/app/core/playback.ts) manages the score, rain and fireplace as separate audio elements. [YouTube URL handling](../client/src/app/domain/youtube.ts) constructs privacy-enhanced embeds only from validated video and playlist IDs.
