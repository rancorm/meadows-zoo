import { evaluate } from 'mathjs';
import { buildScope } from '$lib/utils/rateEvaluator';
import type { System } from '$lib/models/system';
import type { SimulationState } from '$lib/models/simulation';

/**
 * Create an initial simulation state from the system's stock initial values.
 */
export function initSimulation(system: System): SimulationState {
	const stocks: Record<string, number> = {};
	for (const [id, stock] of Object.entries(system.stocks)) {
		stocks[id] = stock.initialValue;
	}
	return { time: 0, stocks };
}

/**
 * Advance the simulation by one time step using Euler integration.
 *
 * For each flow, evaluate its rate expression and apply:
 *   source stock -= rate * dt
 *   target stock += rate * dt
 *
 * Flows with no source (cloud inflow) only add to target.
 * Flows with no target (cloud outflow) only subtract from source.
 */
export function tick(system: System, state: SimulationState, dt: number): SimulationState {
	const scope = buildScope(system.parameters, system.stocks, state.stocks, system.auxiliaries);
	const newStocks = { ...state.stocks };

	for (const flow of Object.values(system.flows)) {
		let rate = 0;
		try {
			const result = evaluate(flow.rateExpression, { ...scope });
			if (typeof result === 'number' && isFinite(result)) {
				rate = result;
			}
		} catch {
			// invalid expression — rate stays 0
		}

		const delta = rate * dt;
		if (flow.source && newStocks[flow.source] !== undefined) {
			newStocks[flow.source] -= delta;
		}
		if (flow.target && newStocks[flow.target] !== undefined) {
			newStocks[flow.target] += delta;
		}
	}

	return { time: state.time + dt, stocks: newStocks };
}
