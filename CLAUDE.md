# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Roblox game built with **roblox-ts** (TypeScript → Luau compiler) and the **Flamework** framework. Uses Rojo for syncing compiled output to Roblox Studio.

## Build Commands

```bash
npm run build    # Compile TypeScript to Luau (output in out/)
npm run watch    # Compile in watch mode
npx eslint src   # Lint the codebase
```

No test framework is configured.

## Architecture

Flamework enforces a **server/client/shared** separation:

- **`src/server/`** — Runs on the Roblox server. Entry point: `runtime.server.ts`. Add services in `services/` (decorated with `@Service()`) and server components in `components/`.
- **`src/client/`** — Runs on player clients. Entry point: `runtime.client.ts`. Add controllers in `controllers/` (decorated with `@Controller()`) and client components in `components/`.
- **`src/shared/`** — Available to both server and client. Network event/function interfaces are defined in `network.ts` and exported as `GlobalEvents`/`GlobalFunctions`.

Flamework auto-discovers decorated classes via `Flamework.addPaths()` calls in the runtime files. New services, controllers, and components placed in the registered directories are automatically loaded.

## Networking

Client-server communication uses Flamework Networking with type-safe interfaces in `src/shared/network.ts`. Add events to `ClientToServerEvents`/`ServerToClientEvents` and functions to `ClientToServerFunctions`/`ServerToClientFunctions`.

## Code Style

- Tabs for indentation, tab width 4, print width 120
- Trailing commas everywhere
- ESLint with `@typescript-eslint`, `roblox-ts`, and `prettier` plugins
- Strict TypeScript mode enabled
