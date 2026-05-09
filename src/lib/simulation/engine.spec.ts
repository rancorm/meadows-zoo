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
