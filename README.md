![Header Image](header.png)

# Meadows Zoo

Systems modeling software based on principles from the book 'Thinking in Systems' by Donella Meadows.

## Purpose

- Intuitively aid systems thinking and teaching.
- No installation, just web browser technology stack.
- Save your work to local disk.
- Open data schemes.

## Development

- Install `nvm`.
- Install `node` via `nvm`.
- Install project dependencies, `pnpm install`.
- Launch development server, `pnpm run dev`.

### Dependencies

Project makes use of the following add-ons:

- D3.js
- Cytoscape.js
- Zod

## Features

- Simplistic easy to use UI elements.
- Stocks, flows, feedback loops, parameters, values, etc.
- Reinforcing (growth/decline) & balancing (stabilizing forces) loops.
- Time stepping and delays for a lag between cause and effect.
- Sliders for parameters (e.g., growth rate).
- Animated flow changes.

## Architecture

- Components
- Graph
- Simulation
- Stores
