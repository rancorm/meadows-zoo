import { z } from 'zod';

export const StockSchema = z.object({
	id: z.string().uuid(),
	name: z.string().min(1),
	initialValue: z.number()
});

export const CreateStockSchema = StockSchema.omit({
	id: true
});

export type Stock = z.infer<typeof StockSchema>;
