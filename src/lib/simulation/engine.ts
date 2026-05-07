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
	const scope = buildScope(system.parameters, system.stocks, state.stocks, system.auxiliaries, {
		time: state.time,
		dt,
	});
	const newStocks = { ...state.stocks };

	// Pass 1: evaluate all flow rates
	const rates = new Map<string, number>();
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
		rates.set(flow.id, rate);
	}

	// Pass 2: compute scale factors for stocks that would go negative
	const scaleFactors = new Map<string, number>();
	const stockOutflows = new Map<string, number>();
	for (const flow of Object.values(system.flows)) {
		const delta = rates.get(flow.id)! * dt;
		if (delta > 0 && flow.source && newStocks[flow.source] !== undefined) {
			stockOutflows.set(flow.source, (stockOutflows.get(flow.source) ?? 0) + delta);
		}
		if (delta < 0 && flow.target && newStocks[flow.target] !== undefined) {
			stockOutflows.set(flow.target, (stockOutflows.get(flow.target) ?? 0) + Math.abs(delta));
		}
	}
	for (const [stockId, totalOutflow] of stockOutflows) {
		if (totalOutflow > newStocks[stockId]) {
			scaleFactors.set(stockId, newStocks[stockId] / totalOutflow);
		}
	}

	// Pass 3: apply scaled deltas
	for (const flow of Object.values(system.flows)) {
		const rate = rates.get(flow.id)!;
		const delta = rate * dt;
		if (flow.source && newStocks[flow.source] !== undefined) {
			const scale = delta > 0 ? (scaleFactors.get(flow.source) ?? 1) : 1;
			newStocks[flow.source] -= delta * scale;
		}
		if (flow.target && newStocks[flow.target] !== undefined) {
			const scale = delta < 0 ? (scaleFactors.get(flow.target) ?? 1) : 1;
			newStocks[flow.target] += delta * scale;
		}
	}

	// Safety clamp
	for (const id of Object.keys(newStocks)) {
		if (newStocks[id] < 0) newStocks[id] = 0;
	}

	return { time: state.time + dt, stocks: newStocks };
}
