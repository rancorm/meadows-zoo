import { evaluate } from 'mathjs';
import type { Auxiliary } from '$lib/models/auxiliary';
import type { Parameter } from '$lib/models/parameter';
import type { Stock } from '$lib/models/stock';

/**
 * Build a scope object mapping parameter, stock, and auxiliary names to their current values.
 */
export function buildScope(
	parameters: Record<string, Parameter>,
	stocks: Record<string, Stock>,
	stockValues: Record<string, number>,
	auxiliaries: Record<string, Auxiliary> = {},
): Record<string, number> {
	const scope: Record<string, number> = {};
	for (const param of Object.values(parameters)) {
		scope[param.name] = param.value;
	}
	for (const [id, stock] of Object.entries(stocks)) {
		scope[stock.name] = stockValues[id] ?? stock.initialValue;
	}
	// Evaluate auxiliaries using the current scope (single pass)
	for (const aux of Object.values(auxiliaries)) {
		try {
			const result = evaluate(aux.expression, { ...scope });
			scope[aux.name] = typeof result === 'number' && isFinite(result) ? result : 0;
		} catch {
			scope[aux.name] = 0;
		}
	}
	return scope;
}

/**
 * Evaluate a rate expression string using mathjs.
 * Returns the numeric result, or 0 if the expression is invalid.
 */
export function evaluateRate(
	expr: string,
	parameters: Record<string, Parameter>,
	stocks: Record<string, Stock>,
	stockValues: Record<string, number> = {},
	auxiliaries: Record<string, Auxiliary> = {},
): number {
	if (!expr.trim()) return 0;
	try {
		const scope = buildScope(parameters, stocks, stockValues, auxiliaries);
		const result = evaluate(expr, scope);
		if (typeof result === 'number' && isFinite(result)) {
			return result;
		}
		return 0;
	} catch {
		return 0;
	}
}
