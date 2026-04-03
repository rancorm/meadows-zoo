import { StockSchema, type Stock } from '$lib/models/stock';
import type { ZodError } from 'zod';

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; errors: ZodError['flatten'] };

export function validateStock(input: unknown): ValidationResult<Stock> {
  const result = StockSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      errors: result.error.flatten
    };
  }

  return {
    success: true,
    data: result.data
  };
}
