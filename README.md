# Lucky Games

Demo game clients built with React and PixiJS. The catalog currently includes a slot machine and a
claw machine.

## Games

- **Crowns of Kemet** — a slot game with classic, cascade and hybrid reel modes, paylines, free
  spins and configurable demo outcomes. The server provides round results; the client presents them.
- **Claw Machine** — a client-side arcade game with a movable claw, toy pile physics, prize delivery and reset controls. It does not use the game server.

## Stack

TypeScript · React · PixiJS 8 · MobX · GSAP · Pixi Sound · Fastify · SQLite · Zod · Vite · Tailwind CSS · Vitest · Playwright · pnpm workspaces.

## Repository layout

```text
apps/server/                  Fastify API and WebSocket server for the slot game
  src/storage/                SQLite database access
packages/contracts/           Shared request and response schemas
src/react/                     Application shell, routes, catalog and About page
  pages/catalog/               Game cards and catalog layout
  pages/egypt-slot/            React entry point for Crowns of Kemet
  pages/claw-machine/          React entry point for Claw Machine
src/games/egypt-slot/src/      Slot game client
  assets/                      Slot asset registration and loading
  controllers/                 Game and scene coordination
  fsm/ and phases-flow/        Game state machine and round phases
  network/                     Slot API and WebSocket communication
  reels/ and reelsMachine/     Reel rendering, animation and behavior
  stores/                      Game, round, balance and interface state
src/games/claw-machine/src/    Claw Machine game client
  application/                 Pixi application setup
  assets/                      Claw Machine asset loading
  controllers/                 Input and gameplay coordination
  events/ and fsm/             Game events and state transitions
  mechanics/                   Claw, toy field, pickup rules and physics
  phases-flow/                 Main gameplay phases
  runtime/, scene/, stores/    Game context, Pixi scene and UI state
public/                        Static assets used by the app and games
```

The React app owns navigation and loads each game page lazily. Each game module manages its Pixi
scene lifecycle. The slot client communicates with the server; Claw Machine currently runs entirely
in the browser.

## Getting started

Install dependencies and start the client with the slot server:

```bash
pnpm install
pnpm dev
```

The Vite client runs at `http://localhost:5400`. The slot server runs alongside it and stores game
data in SQLite under `apps/server/data/`.

Useful commands:

```bash
pnpm dev:client       # run only the Vite client
pnpm server:dev       # run only the slot server
pnpm build            # typecheck and create a production build
pnpm lint             # run ESLint
pnpm test:run         # run Vitest once
pnpm test:e2e         # run the Playwright suites
pnpm format:check     # check formatting with Prettier
```
