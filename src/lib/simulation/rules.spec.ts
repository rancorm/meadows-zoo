import { describe, it, expect } from 'vitest';
import { evaluateRules } from './rules';
import type { System } from '$lib/models/system';
import type { Rule } from '$lib/models/rule';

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

const rule = (id: string, name: string, expression: string, enabled = true): Rule => ({
	id,
	name,
	expression,
	enabled,
});

describe('evaluateRules', () => {
	it('returns no triggered rules when none exist', () => {
		expect(evaluateRules(mkSystem(), { time: 0, stocks: {} })).toEqual([]);
	});

	it('reports rules whose expression evaluates to true', () => {
		const system = mkSystem({
			rules: {
				r1: rule('r1', 'positive', 't > 0'),
				r2: rule('r2', 'never', 't < 0'),
			},
		});
		expect(evaluateRules(system, { time: 5, stocks: {} })).toEqual([
			{ id: 'r1', name: 'positive' },
		]);
	});

	it('skips disabled rules even when their expression is true', () => {
		const system = mkSystem({
			rules: { r1: rule('r1', 'off', 't > 0', false) },
		});
		expect(evaluateRules(system, { time: 5, stocks: {} })).toEqual([]);
	});

	it('skips rules with empty or whitespace-only expressions', () => {
		const system = mkSystem({
			rules: {
				a: rule('a', 'blank', ''),
				b: rule('b', 'spaces', '   '),
			},
		});
		expect(evaluateRules(system, { time: 5, stocks: {} })).toEqual([]);
	});

	it('skips rules whose expression throws or returns a non-boolean', () => {
		const system = mkSystem({
			rules: {
				a: rule('a', 'broken', '1 +'),
				b: rule('b', 'numeric', '1 + 1'),
			},
		});
		expect(evaluateRules(system, { time: 5, stocks: {} })).toEqual([]);
	});

	it('triggers when a boolean auxiliary is referenced directly', () => {
		const system = mkSystem({
			stocks: { a: { id: 'a', name: 'Pop', initialValue: 0 } },
			parameters: { p: { id: 'p', name: 'threshold', value: 100 } },
			auxiliaries: {
				x: { id: 'x', name: 'breached', expression: 'Pop >= threshold' },
			},
			rules: { r: rule('r', 'breach', 'breached') },
		});
		expect(evaluateRules(system, { time: 0, stocks: { a: 50 } })).toEqual([]);
		expect(evaluateRules(system, { time: 0, stocks: { a: 100 } })).toEqual([
			{ id: 'r', name: 'breach' },
		]);
	});

	it('evaluates rules against parameters, stocks, and auxiliaries', () => {
		const system = mkSystem({
			stocks: { a: { id: 'a', name: 'Pop', initialValue: 0 } },
			parameters: { p: { id: 'p', name: 'threshold', value: 100 } },
			auxiliaries: { x: { id: 'x', name: 'gap', expression: 'threshold - Pop' } },
			rules: { r: rule('r', 'breach', 'gap <= 0') },
		});
		expect(evaluateRules(system, { time: 0, stocks: { a: 99 } })).toEqual([]);
		expect(evaluateRules(system, { time: 0, stocks: { a: 100 } })).toEqual([
			{ id: 'r', name: 'breach' },
		]);
	});
});
