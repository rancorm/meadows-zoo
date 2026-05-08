![Header Image](header.png)

> “If a factory is torn down but the rationality which produced it is left standing, then that rationality will simply produce another factory. If a revolution destroys a government, but the systematic patterns of thought that produced that government are left intact, then those patterns will repeat themselves.... There's so much talk about the system. And so little understanding.”
> -Robert Pirsig, *Zen and the Art of Motorcycle Maintenance*

# Meadows Zoo

Systems modeling software based on principles from the book 'Thinking in Systems' by Donella Meadows.

## Purpose

- Intuitively aid systems thinking and teaching
- No installation
- Just web browser technology
- Save your work to local disk
- Open data schemes

## Development

- Install `nvm`
- Install `node` via `nvm`
- Install project dependencies — `pnpm install`
- Launch development server — `pnpm dev`
- Build for production — `pnpm build`
- Run the production server (with LAN sharing) — `pnpm host`

### Dependencies

Project makes use of the following add-ons:

- cytoscape — graph rendering
- mathjs — rate-expression evaluation
- zod — schema validation
- uuid — entity IDs
- ws — WebSocket server for remote viewing
- qrcode — QR code in the share-to-LAN banner

## Features

- Simplistic, easy-to-use UI elements
- Stocks, flows, feedback loops, parameters, auxiliaries
- Reinforcing (growth/decline) & balancing (stabilizing) loops
- Time stepping with configurable `dt` and optional `runtime`
- Rate expressions can reference `t` (current time) and `dt`, e.g.
  `t < 6 ? 0 : 5` for a step-function inflow
- Sliders for parameters (e.g., growth rate)
- Animated flow changes
- Auxiliary computed values
- Rules that can pause the simulation when a condition is met
- Sample systems: Bathtub, Population Growth, SIR Epidemic

## Remote viewing (LAN sharing)

For classroom use, the teacher can broadcast their session to students on the
same network:

1. Teacher: `pnpm host` (or `pnpm dev`), open `/simulator`, click **Share to
   LAN**. The banner shows the LAN URL plus a QR code.
2. Students: open the URL on any device — `http://<teacher-ip>:<port>/view` —
   to see the system graph and live simulation in read-only mode.

Students see new stocks/flows as the teacher draws them and ticks as the
simulation runs. Late joiners get the latest snapshot on connect. Tap a
stock/flow/auxiliary in the viewer to plot it locally.

## Architecture

- `src/routes/simulator` — editor + sim loop + Share-to-LAN host
- `src/routes/view` — read-only viewer
- `src/lib/components` — Canvas (Cytoscape), Toolbar, SimulationControls,
  Inspector, ParametersPanel, StatePanel, Graph
- `src/lib/simulation` — Euler integrator and rules engine
- `src/lib/canvas/hydrate.ts` — populate Cytoscape from a System (shared by
  editor and viewer)
- `src/lib/wire.ts` + `src/lib/net/connection.ts` — WebSocket protocol and
  client wrapper
- `server/hub.js` — single-room WS hub (host + viewers + last snapshot, with
  per-viewer state coalescing)
- `server.js` — production Node entry: SvelteKit handler + `/socket` upgrade
