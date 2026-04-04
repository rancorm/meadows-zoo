import { z } from 'zod';

export const StockSchema = z.object({
	id: z.string().uuid(),
	name: z.string().min(1),
	label: z.string().min(1).optional(),
	initialValue: z.number().finite(),
	units: z.string().min(1).optional(),
	x: z.number().finite().optional(),
	y: z.number().finite().optional(),
});
export const CreateStockSchema = StockSchema.omit({
	id: true,
});

export type Stock = z.infer<typeof StockSchema>;
