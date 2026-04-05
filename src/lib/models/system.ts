import { z } from 'zod';
import { StockSchema } from '$lib/models/stock';
import { ParameterSchema } from '$lib/models/parameter';
import { FlowSchema } from '$lib/models/flow';

export const SystemSchema = z.object({
	version: z.string().default('1.0'),
	name: z.string().min(1),
	stocks: z.record(z.string().uuid(), StockSchema),
	parameters: z.record(z.string().uuid(), ParameterSchema),
	flows: z.record(z.string().uuid(), FlowSchema),
});

export type System = z.infer<typeof SystemSchema>;
