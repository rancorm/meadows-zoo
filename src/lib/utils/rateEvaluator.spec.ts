import { describe, it, expect } from 'vitest';
import { buildScope, evaluateRate } from './rateEvaluator';
import type { Stock } from '$lib/models/stock';
import type { Parameter } from '$lib/models/parameter';
import type { Auxiliary } from '$lib/models/auxiliary';

const stock = (id: string, name: string, initialValue: number): Stock => ({
	id,
	name,
	initialValue,
});
const param = (id: string, name: string, value: number): Parameter => ({ id, name, value });
const aux = (id: string, name: string, expression: string): Auxiliary => ({
	id,
	name,
	expression,
});

describe('buildScope', () => {
	it('maps parameters by name', () => {
		const scope = buildScope({ p: param('p', 'rate', 0.5) }, {}, {}, {});
		expect(scope).toEqual({ rate: 0.5 });
	});

	it('uses stockValues over initialValue when present', () => {
		const scope = buildScope({}, { a: stock('a', 'A', 100) }, { a: 7 }, {});
		expect(scope.A).toBe(7);
	});

	it('falls back to initialValue when no stockValue is supplied', () => {
		const scope = buildScope({}, { a: stock('a', 'A', 100) }, {}, {});
		expect(scope.A).toBe(100);
	});

	it('omits t and dt when no time context is given', () => {
		const scope = buildScope({}, {}, {}, {});
		expect('t' in scope).toBe(false);
		expect('dt' in scope).toBe(false);
	});

	it('injects t and dt when time context is provided', () => {
		const scope = buildScope({}, {}, {}, {}, { time: 3, dt: 0.25 });
		expect(scope.t).toBe(3);
		expect(scope.dt).toBe(0.25);
	});

	it('evaluates auxiliaries against parameters and stocks', () => {
		const scope = buildScope(
			{ r: param('r', 'rate', 0.1) },
			{ a: stock('a', 'Pop', 0) },
			{ a: 200 },
			{ x: aux('x', 'newCases', 'rate * Pop') },
		);
		expect(scope.newCases).toBeCloseTo(20);
	});

	it('keeps a true boolean auxiliary as boolean true', () => {
		const scope = buildScope(
			{ p: param('p', 'threshold', 100) },
			{ a: stock('a', 'Pop', 0) },
			{ a: 150 },
			{ x: aux('x', 'breached', 'Pop >= threshold') },
		);
		expect(scope.breached).toBe(true);
	});

	it('keeps a false boolean auxiliary as boolean false (not coerced to 0)', () => {
		const scope = buildScope(
			{ p: param('p', 'threshold', 100) },
			{ a: stock('a', 'Pop', 0) },
			{ a: 50 },
			{ x: aux('x', 'breached', 'Pop >= threshold') },
		);
		expect(scope.breached).toBe(false);
	});

	it('treats invalid auxiliary expressions as 0', () => {
		const scope = buildScope({}, {}, {}, { x: aux('x', 'broken', '1 +') });
		expect(scope.broken).toBe(0);
	});

	it('treats non-finite auxiliary results as 0', () => {
		const scope = buildScope({}, {}, {}, { x: aux('x', 'div', '1 / 0') });
		expect(scope.div).toBe(0);
	});

	it('does not mutate the inputs', () => {
		const stocks = { a: stock('a', 'A', 5) };
		const stockValues = { a: 9 };
		const parameters = { p: param('p', 'rate', 1) };
		const auxiliaries = { x: aux('x', 'doubled', 'rate * 2') };
		buildScope(parameters, stocks, stockValues, auxiliaries, { time: 1, dt: 1 });
		expect(stockValues).toEqual({ a: 9 });
		expect(parameters).toEqual({ p: { id: 'p', name: 'rate', value: 1 } });
	});
});

describe('evaluateRate', () => {
	it('returns 0 for empty expressions', () => {
		expect(evaluateRate('', {}, {})).toBe(0);
		expect(evaluateRate('   ', {}, {})).toBe(0);
	});

	it('returns 0 for invalid expressions', () => {
		expect(evaluateRate('1 +', {}, {})).toBe(0);
	});

	it('returns 0 for non-finite results', () => {
		expect(evaluateRate('1 / 0', {}, {})).toBe(0);
	});

	it('evaluates expressions referencing parameters and stocks', () => {
		const result = evaluateRate(
			'rate * Pop',
			{ r: param('r', 'rate', 0.05) },
			{ a: stock('a', 'Pop', 0) },
			{ a: 200 },
		);
		expect(result).toBeCloseTo(10);
	});

	it('passes t and dt through to the expression', () => {
		expect(evaluateRate('t < 2 ? 0 : dt', {}, {}, {}, {}, { time: 5, dt: 0.5 })).toBe(0.5);
		expect(evaluateRate('t < 2 ? 0 : dt', {}, {}, {}, {}, { time: 1, dt: 0.5 })).toBe(0);
	});
});
