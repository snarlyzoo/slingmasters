# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Roblox game built with **roblox-ts** (TypeScript → Luau compiler) and the **Flamework** framework. Uses Rojo for syncing compiled output to Roblox Studio.

The game is called **Slingmasters** — a turn-based 1v1 competitive game where players fire projectiles at angles/powers, alternating turns. Supports human vs. human and human vs. AI bot play.

## Build Commands

```bash
npm run build            # Compile both places
npm run build:lobby      # Compile only the Lobby place
npm run build:match      # Compile only the Match place
npm run watch            # Watch both places concurrently
npm run watch:lobby      # Watch Lobby only
npm run watch:match      # Watch Match only
npx eslint src           # Lint the codebase
```

No test framework is configured.

## Architecture

### Two Separate Roblox Places

The project compiles to **two distinct Roblox places**, each with its own tsconfig and Rojo project file:

| Place | tsconfig              | Project file         | Source       |
| ----- | --------------------- | -------------------- | ------------ |
| Lobby | `tsconfig.lobby.json` | `lobby.project.json` | `src/lobby/` |
| Match | `tsconfig.match.json` | `match.project.json` | `src/match/` |

Both import from `src/shared/` (global constants/types) and their own `src/<place>/shared/` (place-level networking types).

### Directory Structure

```
src/
├── shared/                  # Global types and constants (both places)
├── lobby/
│   ├── client/              # runtime.client.ts, controllers/, components/
│   ├── server/              # runtime.server.ts, services/, components/
│   └── shared/              # network.ts (lobby networking)
└── match/
    ├── client/              # runtime.client.ts, controllers/, atoms/, ui/
    ├── server/              # runtime.server.ts, services/, components/, classes/
    └── shared/              # network.ts, types/ (match networking & types)
```

### Flamework Auto-Discovery

Flamework auto-discovers decorated classes via `Flamework.addPaths()` in the runtime files. New services (`@Service()`), controllers (`@Controller()`), and components (`@Component()`) placed in registered directories are picked up automatically.

### Networking

Each place has its own `shared/network.ts` defining `ClientToServerEvents`, `ServerToClientEvents`, `ClientToServerFunctions`, and `ServerToClientFunctions`. The global `src/shared/` is **not** for networking — those go in the place-specific `shared/`.

**Match place events** (`match/shared/network.ts`):

-   `ReportMatchId(matchId)` — client → server on join (client sends its teleport matchId)
-   `RequestShot(angle, power)` — client → server (player submits their shot)
-   `MatchStarted(player1, player2)` — server → all clients
-   `TurnStarted(player, duration)` — server → all clients

Lobby has no active network events yet.

### Cross-Place Communication

MemoryStore is used to pass `MatchConfig` from Lobby to Match:

1. Lobby generates a unique `matchId`, stores `MatchConfig` in MemoryStore (`"MatchConfigs"` map, 5-min TTL), then teleports players
2. In Match, the client extracts `matchId` from teleport data and fires `ReportMatchId` to the server
3. `MatchConfigService` fetches the config from MemoryStore (3 attempts, 0.5s delay), resolves a Promise
4. `MatchService` uses the config to wait for the right players to connect

### IMatchPlayer Polymorphism

Both real players and AI bots implement `IMatchPlayer` (defined in `match/server/types/`):

```typescript
interface IMatchPlayer {
	readonly instance: Player | MatchBotInstance;
	loadCharacterAsync(): Promise<Model>;
	waitForFire(timeout: number): Promise<{ angle: number; power: number }>;
}
```

`MatchPlayerComponent` (real players) and `MatchBot` (AI) both satisfy this interface. `MatchService` uses only the interface, enabling clean bot/human parity in the turn loop.

### Client State Management

The Match client uses **Charm** atoms (`match/client/atoms/`) for reactive state:

-   `matchStateTypeAtom`: `MatchStateType` enum (WaitingForPlayers → Countdown → InProgress)
-   `matchPlayersAtom`: `{ player1, player2 }` — set when `MatchStarted` fires

`MatchController` updates atoms from network events; the React UI subscribes to atoms.

### React UI (Match Client)

UI is mounted in `match/client/ui/index.ts` and renders screens/components based on atom state. Structure:

-   `ui/screens/` — LoadingScreen, MatchIntroScreen, GameScreen
-   `ui/components/game/` — PlayerHUD
-   `ui/components/intro/` — PlayerBanner

### Lobby TEST_MODE

`LobbyService` has a `TEST_MODE` constant (`"two-player"` or `"bot"`) for local testing. In `"bot"` mode, one player is paired with an AI; in `"two-player"`, it waits for two real players. `TEST_BOT_DIFFICULTY` is also configurable.

## Key Files

| File                                               | Purpose                                                        |
| -------------------------------------------------- | -------------------------------------------------------------- |
| `src/shared/constants/index.ts`                    | `PLACE_IDS`, `MEMORY_STORE_MAP_NAME`, `MATCH_CONFIG_TTL`       |
| `src/shared/types/index.ts`                        | `BotDifficulty`, `MatchConfig`                                 |
| `src/lobby/server/services/LobbyService.ts`        | Matchmaking, MemoryStore write, teleport                       |
| `src/match/server/services/MatchService.ts`        | Turn loop, countdown, match orchestration                      |
| `src/match/server/services/PlayerService.ts`       | Player join tracking, assignment to roles                      |
| `src/match/server/services/MatchConfigService.ts`  | MemoryStore fetch, matchId reporting                           |
| `src/match/server/classes/MatchBot.ts`             | Bot AI — random angle/power after delay                        |
| `src/match/client/controllers/MatchController.ts`  | Network event → atom updates, game state                       |
| `src/match/client/controllers/CameraController.ts` | Scriptable camera, turn transitions                            |
| `src/match/client/atoms/index.ts`                  | Charm atoms for UI reactivity                                  |
| `src/match/shared/network.ts`                      | Match place network event definitions                          |
| `src/match/server/constants/index.ts`              | Turn duration (20s), countdown (3s), bot user IDs, team colors |
| `src/match/client/constants/index.ts`              | Camera FOV (30°), view distance (40 studs)                     |

## Code Style

-   Tabs for indentation, tab width 4, print width 120
-   Trailing commas everywhere
-   ESLint with `@typescript-eslint`, `roblox-ts`, and `prettier` plugins
-   Strict TypeScript mode enabled
