import { describe, it, expect } from 'vitest';
import { initSimulation, tick } from './engine';
import type { System } from '$lib/models/system';
import type { Stock } from '$lib/models/stock';
import type { Flow } from '$lib/models/flow';
import type { Parameter } from '$lib/models/parameter';
import type { Auxiliary } from '$lib/models/auxiliary';

function mkSystem(overrides: Partial<System> = {}): System {
	return {
		version: '1.0',
		name: 'test',
		dt: 1,
		stocks: {},
		parameters: {},
		flows: {},
		loops: {},
		auxiliaries: {},
		rules: {},
		...overrides,
	};
}

const stock = (id: string, name: string, initialValue: number): Stock => ({
	id,
	name,
	initialValue,
});
const flow = (id: string, name: string, opts: Partial<Flow>): Flow => ({
	id,
	name,
	rateExpression: '0',
	labelPosition: 'bottom',
	...opts,
});
const param = (id: string, name: string, value: number): Parameter => ({ id, name, value });
const aux = (id: string, name: string, expression: string): Auxiliary => ({
	id,
	name,
	expression,
});

describe('initSimulation', () => {
	it('starts at time 0', () => {
		expect(initSimulation(mkSystem()).time).toBe(0);
	});

	it('seeds stocks from their initialValue', () => {
		const system = mkSystem({
			stocks: {
				a: stock('a', 'A', 10),
				b: stock('b', 'B', -3),
			},
		});
		expect(initSimulation(system).stocks).toEqual({ a: 10, b: -3 });
	});

	it('returns an empty stocks map when the system has no stocks', () => {
		expect(initSimulation(mkSystem()).stocks).toEqual({});
	});
});

describe('tick', () => {
	it('advances time by dt', () => {
		expect(tick(mkSystem(), { time: 4, stocks: {} }, 0.5).time).toBe(4.5);
	});

	it('cloud inflow adds to target stock only', () => {
		const system = mkSystem({
			stocks: { a: stock('a', 'A', 0) },
			flows: { f: flow('f', 'F', { target: 'a', rateExpression: '5' }) },
		});
		expect(tick(system, initSimulation(system), 1).stocks.a).toBe(5);
	});

	it('cloud outflow subtracts from source stock only', () => {
		const system = mkSystem({
			stocks: { a: stock('a', 'A', 10) },
			flows: { f: flow('f', 'F', { source: 'a', rateExpression: '3' }) },
		});
		expect(tick(system, initSimulation(system), 1).stocks.a).toBe(7);
	});

	it('moves quantity from source to target on a positive rate', () => {
		const system = mkSystem({
			stocks: {
				a: stock('a', 'A', 10),
				b: stock('b', 'B', 0),
			},
			flows: {
				f: flow('f', 'F', { source: 'a', target: 'b', rateExpression: '2' }),
			},
		});
		expect(tick(system, initSimulation(system), 1).stocks).toEqual({ a: 8, b: 2 });
	});

	it('scales rate by dt', () => {
		const system = mkSystem({
			stocks: { a: stock('a', 'A', 0) },
			flows: { f: flow('f', 'F', { target: 'a', rateExpression: '10' }) },
		});
		expect(tick(system, initSimulation(system), 0.25).stocks.a).toBe(2.5);
	});

	it('reverses flow direction on a negative rate', () => {
		const system = mkSystem({
			stocks: {
				a: stock('a', 'A', 5),
				b: stock('b', 'B', 5),
			},
			flows: {
				f: flow('f', 'F', { source: 'a', target: 'b', rateExpression: '-2' }),
			},
		});
		expect(tick(system, initSimulation(system), 1).stocks).toEqual({ a: 7, b: 3 });
	});

	it('references parameters in rate expressions', () => {
		const system = mkSystem({
			stocks: { a: stock('a', 'A', 0) },
			parameters: { r: param('r', 'rate', 4) },
			flows: { f: flow('f', 'F', { target: 'a', rateExpression: 'rate' }) },
		});
		expect(tick(system, initSimulation(system), 1).stocks.a).toBe(4);
	});

	it('references stock values in rate expressions', () => {
		const system = mkSystem({
			stocks: { a: stock('a', 'A', 100) },
			flows: { f: flow('f', 'F', { source: 'a', rateExpression: 'A * 0.1' }) },
		});
		expect(tick(system, initSimulation(system), 1).stocks.a).toBeCloseTo(90);
	});

	it('references auxiliaries in rate expressions', () => {
		const system = mkSystem({
			stocks: { a: stock('a', 'A', 0) },
			parameters: { r: param('r', 'rate', 3) },
			auxiliaries: { x: aux('x', 'doubled', 'rate * 2') },
			flows: { f: flow('f', 'F', { target: 'a', rateExpression: 'doubled' }) },
		});
		expect(tick(system, initSimulation(system), 1).stocks.a).toBe(6);
	});

	it('exposes t and dt to rate expressions', () => {
		const system = mkSystem({
			stocks: { a: stock('a', 'A', 0) },
			flows: { f: flow('f', 'F', { target: 'a', rateExpression: 't < 2 ? 0 : 5' }) },
		});
		expect(tick(system, { time: 0, stocks: { a: 0 } }, 1).stocks.a).toBe(0);
		expect(tick(system, { time: 3, stocks: { a: 0 } }, 1).stocks.a).toBe(5);
	});

	it('uses a boolean auxiliary in a rate-expression conditional', () => {
		const system = mkSystem({
			stocks: {
				a: stock('a', 'A', 0),
				b: stock('b', 'B', 50),
			},
			parameters: { p: param('p', 'threshold', 100) },
			auxiliaries: { x: aux('x', 'low', 'B < threshold') },
			flows: {
				f: flow('f', 'F', { target: 'a', rateExpression: 'low ? 10 : 0' }),
			},
		});
		expect(tick(system, initSimulation(system), 1).stocks.a).toBe(10);
	});

	it('treats an invalid rate expression as zero rather than crashing', () => {
		const system = mkSystem({
			stocks: { a: stock('a', 'A', 5) },
			flows: { f: flow('f', 'F', { source: 'a', rateExpression: '1 +' }) },
		});
		expect(tick(system, initSimulation(system), 1).stocks.a).toBe(5);
	});

	it('clamps a cloud outflow so the source cannot go below 0', () => {
		const system = mkSystem({
			stocks: { a: stock('a', 'A', 3) },
			flows: { f: flow('f', 'F', { source: 'a', rateExpression: '10' }) },
		});
		expect(tick(system, initSimulation(system), 1).stocks.a).toBe(0);
	});

	it('drains an exhausted stock to 0 across competing cloud outflows', () => {
		const system = mkSystem({
			stocks: { a: stock('a', 'A', 10) },
			flows: {
				f1: flow('f1', 'F1', { source: 'a', rateExpression: '30' }),
				f2: flow('f2', 'F2', { source: 'a', rateExpression: '20' }),
			},
		});
		expect(tick(system, initSimulation(system), 1).stocks.a).toBe(0);
	});

	it('safety-clamps negative input stock values back up to 0', () => {
		const system = mkSystem({ stocks: { a: stock('a', 'A', 0) } });
		const next = tick(system, { time: 0, stocks: { a: -5 } }, 1);
		expect(next.stocks.a).toBe(0);
	});

	it('does not mutate the prior state', () => {
		const system = mkSystem({
			stocks: { a: stock('a', 'A', 10) },
			flows: { f: flow('f', 'F', { source: 'a', rateExpression: '1' }) },
		});
		const prev = initSimulation(system);
		tick(system, prev, 1);
		expect(prev).toEqual({ time: 0, stocks: { a: 10 } });
	});

	it('conserves mass when an exhausted source feeds target stocks', () => {
		const system = mkSystem({
			stocks: {
				a: stock('a', 'A', 10),
				b: stock('b', 'B', 0),
				c: stock('c', 'C', 0),
			},
			flows: {
				f1: flow('f1', 'F1', { source: 'a', target: 'b', rateExpression: '30' }),
				f2: flow('f2', 'F2', { source: 'a', target: 'c', rateExpression: '20' }),
			},
		});
		const next = tick(system, initSimulation(system), 1);
		expect(next.stocks.a).toBe(0);
		expect(next.stocks.b + next.stocks.c).toBeCloseTo(10);
		// Demand was 30:20, so B receives 60% of the available 10.
		expect(next.stocks.b).toBeCloseTo(6);
		expect(next.stocks.c).toBeCloseTo(4);
	});

	it('conserves mass when an exhausted target is drained by a negative-rate flow', () => {
		const system = mkSystem({
			stocks: {
				a: stock('a', 'A', 0),
				b: stock('b', 'B', 3),
			},
			flows: {
				f: flow('f', 'F', { source: 'a', target: 'b', rateExpression: '-10' }),
			},
		});
		const next = tick(system, initSimulation(system), 1);
		expect(next.stocks.b).toBe(0);
		expect(next.stocks.a).toBeCloseTo(3);
	});
});

describe('tick (rk4 integrator)', () => {
	it('matches Euler exactly when the rate is constant', () => {
		const stocks = { a: stock('a', 'A', 0) };
		const flows = { f: flow('f', 'F', { target: 'a', rateExpression: '5' }) };
		const eulerSys = mkSystem({ stocks, flows });
		const rk4Sys = mkSystem({ stocks, flows, integrator: 'rk4' });
		const eulerOut = tick(eulerSys, initSimulation(eulerSys), 1).stocks.a;
		const rk4Out = tick(rk4Sys, initSimulation(rk4Sys), 1).stocks.a;
		expect(rk4Out).toBeCloseTo(eulerOut);
		expect(rk4Out).toBe(5);
	});

	it('integrates exponential decay more accurately than Euler', () => {
		// dy/dt = -k*y, analytic y(1) = 100 * exp(-1) ≈ 36.788.
		const stocks = () => ({ a: stock('a', 'A', 100) });
		const flows = () => ({
			f: flow('f', 'F', { source: 'a', rateExpression: 'k * A' }),
		});
		const params = () => ({ k: param('k', 'k', 1) });
		const eulerSys = mkSystem({ stocks: stocks(), flows: flows(), parameters: params() });
		const rk4Sys = mkSystem({
			stocks: stocks(),
			flows: flows(),
			parameters: params(),
			integrator: 'rk4',
		});
		const dt = 0.1;
		let eulerState = initSimulation(eulerSys);
		let rk4State = initSimulation(rk4Sys);
		for (let i = 0; i < 10; i++) {
			eulerState = tick(eulerSys, eulerState, dt);
			rk4State = tick(rk4Sys, rk4State, dt);
		}
		const exact = 100 * Math.exp(-1);
		const eulerErr = Math.abs(eulerState.stocks.a - exact);
		const rk4Err = Math.abs(rk4State.stocks.a - exact);
		expect(rk4Err).toBeLessThan(eulerErr);
		expect(rk4Err).toBeLessThan(0.01);
	});

	it('conserves mass under exhaustion the same way Euler does', () => {
		const system = mkSystem({
			integrator: 'rk4',
			stocks: {
				a: stock('a', 'A', 10),
				b: stock('b', 'B', 0),
				c: stock('c', 'C', 0),
			},
			flows: {
				f1: flow('f1', 'F1', { source: 'a', target: 'b', rateExpression: '30' }),
				f2: flow('f2', 'F2', { source: 'a', target: 'c', rateExpression: '20' }),
			},
		});
		const next = tick(system, initSimulation(system), 1);
		expect(next.stocks.a).toBe(0);
		expect(next.stocks.b + next.stocks.c).toBeCloseTo(10);
	});

	it('falls back to Euler when integrator is unset', () => {
		const stocks = { a: stock('a', 'A', 0) };
		const flows = { f: flow('f', 'F', { target: 'a', rateExpression: '7' }) };
		const sys = mkSystem({ stocks, flows });
		expect(sys.integrator).toBeUndefined();
		expect(tick(sys, initSimulation(sys), 1).stocks.a).toBe(7);
	});

	it('samples the rate at the midpoint of the step for time-varying inflow', () => {
		// Linear ramp f(t) = t. RK4 over [0, 1] integrates exactly to 0.5;
		// Euler with one full step uses f(0)=0 and yields 0.
		const stocks = { a: stock('a', 'A', 0) };
		const flows = { f: flow('f', 'F', { target: 'a', rateExpression: 't' }) };
		const eulerSys = mkSystem({ stocks, flows });
		const rk4Sys = mkSystem({ stocks, flows, integrator: 'rk4' });
		expect(tick(eulerSys, initSimulation(eulerSys), 1).stocks.a).toBe(0);
		expect(tick(rk4Sys, initSimulation(rk4Sys), 1).stocks.a).toBeCloseTo(0.5);
	});
});
