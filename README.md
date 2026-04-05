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
- Install project dependencies - `pnpm install`
- Launch development server - `pnpm run dev`

### Dependencies

Project makes use of the following add-ons:

- cytoscape
- mathjs
- zod
- uuid

## Features

- Simplistic easy to use UI elements
- Stocks, flows, feedback loops, parameters, etc.
- Reinforcing (growth/decline) & balancing (stabilizing forces) loops
- Time stepping and delays for a lag between cause and effect
- Sliders for parameters (e.g., growth rate)
- Animated flow changes
- Auxiliary computed values

## Architecture

- Components
- Graph
- Simulation
- Stores
