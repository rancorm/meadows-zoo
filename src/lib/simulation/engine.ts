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
 * Advance the simulation by one time step. Dispatches to the configured
 * integrator (Euler by default, or RK4 when system.integrator === 'rk4').
 *
 * For each flow, the chosen integrator evaluates its rate expression and
 * applies, in net:
 *   source stock -= rate * dt
 *   target stock += rate * dt
 *
 * Flows with no source (cloud inflow) only add to target; flows with no
 * target (cloud outflow) only subtract from source.
 */
export function tick(system: System, state: SimulationState, dt: number): SimulationState {
	if (system.integrator === 'rk4') {
		return rk4Step(system, state, dt);
	}
	return eulerStep(system, state, dt);
}

function eulerStep(system: System, state: SimulationState, dt: number): SimulationState {
	const scope = buildScope(system.parameters, system.stocks, state.stocks, system.auxiliaries, {
		time: state.time,
		dt,
	});
	const rates = evaluateFlowRates(system, scope);
	const newStocks = applyDeltas(system, state.stocks, rates, dt);
	return { time: state.time + dt, stocks: newStocks };
}

/**
 * Classical fourth-order Runge–Kutta step. Samples flow rates at four
 * intermediate states (t, t+dt/2, t+dt/2, t+dt) and combines them as
 *   rate = (k1 + 2·k2 + 2·k3 + k4) / 6
 * before applying the same conservation-aware scaling as Euler.
 *
 * Intermediate states clamp negative stocks to 0 so rate expressions like
 * `A * 0.1` never see a negative `A`. Conservation under exhaustion is
 * enforced once at the final apply step rather than per substep.
 */
function rk4Step(system: System, state: SimulationState, dt: number): SimulationState {
	const t = state.time;

	const scope1 = buildScope(system.parameters, system.stocks, state.stocks, system.auxiliaries, {
		time: t,
		dt,
	});
	const k1 = evaluateFlowRates(system, scope1);

	const stocks2 = advanceStocks(system, state.stocks, k1, dt / 2);
	const scope2 = buildScope(system.parameters, system.stocks, stocks2, system.auxiliaries, {
		time: t + dt / 2,
		dt,
	});
	const k2 = evaluateFlowRates(system, scope2);

	const stocks3 = advanceStocks(system, state.stocks, k2, dt / 2);
	const scope3 = buildScope(system.parameters, system.stocks, stocks3, system.auxiliaries, {
		time: t + dt / 2,
		dt,
	});
	const k3 = evaluateFlowRates(system, scope3);

	const stocks4 = advanceStocks(system, state.stocks, k3, dt);
	const scope4 = buildScope(system.parameters, system.stocks, stocks4, system.auxiliaries, {
		time: t + dt,
		dt,
	});
	const k4 = evaluateFlowRates(system, scope4);

	const combined = new Map<string, number>();
	for (const id of k1.keys()) {
		const r = (k1.get(id)! + 2 * k2.get(id)! + 2 * k3.get(id)! + k4.get(id)!) / 6;
		combined.set(id, r);
	}

	const newStocks = applyDeltas(system, state.stocks, combined, dt);
	return { time: t + dt, stocks: newStocks };
}

function evaluateFlowRates(
	system: System,
	scope: Record<string, number | boolean>,
): Map<string, number> {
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
	return rates;
}

/**
 * Compute hypothetical stock values after applying `rates` for `subDt`
 * without conservation scaling. Used only to build intermediate RK4
 * states; clamped to 0 so rate evaluators never see negative stocks.
 */
function advanceStocks(
	system: System,
	currentStocks: Record<string, number>,
	rates: Map<string, number>,
	subDt: number,
): Record<string, number> {
	const result = { ...currentStocks };
	for (const flow of Object.values(system.flows)) {
		const delta = rates.get(flow.id)! * subDt;
		if (flow.source && result[flow.source] !== undefined) result[flow.source] -= delta;
		if (flow.target && result[flow.target] !== undefined) result[flow.target] += delta;
	}
	for (const id of Object.keys(result)) {
		if (result[id] < 0) result[id] = 0;
	}
	return result;
}

/**
 * Apply per-flow rates over `dt` to the current stocks, scaling each flow
 * symmetrically when its draining endpoint would otherwise go negative.
 * The same scale factor is applied to both ends so mass is conserved
 * across the flow.
 */
function applyDeltas(
	system: System,
	currentStocks: Record<string, number>,
	rates: Map<string, number>,
	dt: number,
): Record<string, number> {
	const newStocks = { ...currentStocks };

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

	for (const id of Object.keys(newStocks)) {
		if (newStocks[id] < 0) newStocks[id] = 0;
	}

	return newStocks;
}
