import { evaluate } from 'mathjs';
import type { Parameter } from '$lib/models/parameter';
import type { Stock } from '$lib/models/stock';

/**
 * Build a scope object mapping parameter and stock names to their current values.
 */
export function buildScope(
	parameters: Record<string, Parameter>,
	stocks: Record<string, Stock>,
	stockValues: Record<string, number>,
): Record<string, number> {
	const scope: Record<string, number> = {};
	for (const param of Object.values(parameters)) {
		scope[param.name] = param.value;
	}
	for (const [id, stock] of Object.entries(stocks)) {
		scope[stock.name] = stockValues[id] ?? stock.initialValue;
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
): number {
	if (!expr.trim()) return 0;
	try {
		const scope = buildScope(parameters, stocks, stockValues);
		const result = evaluate(expr, scope);
		if (typeof result === 'number' && isFinite(result)) {
			return result;
		}
		return 0;
	} catch {
		return 0;
	}
}
