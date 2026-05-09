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

	// Pass 3: apply scaled deltas. The same scale applies to both ends of a
	// flow so that mass is conserved when a draining endpoint is exhausted.
	for (const flow of Object.values(system.flows)) {
		const rate = rates.get(flow.id)!;
		const delta = rate * dt;
		let scale = 1;
		if (delta > 0 && flow.source) {
			scale = scaleFactors.get(flow.source) ?? 1;
		} else if (delta < 0 && flow.target) {
			scale = scaleFactors.get(flow.target) ?? 1;
		}
		const scaledDelta = delta * scale;
		if (flow.source && newStocks[flow.source] !== undefined) {
			newStocks[flow.source] -= scaledDelta;
		}
		if (flow.target && newStocks[flow.target] !== undefined) {
			newStocks[flow.target] += scaledDelta;
		}
	}

	// Safety clamp
	for (const id of Object.keys(newStocks)) {
		if (newStocks[id] < 0) newStocks[id] = 0;
	}

	return { time: state.time + dt, stocks: newStocks };
}
