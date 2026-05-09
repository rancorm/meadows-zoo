import { z } from 'zod';
import { StockSchema } from '$lib/models/stock';
import { ParameterSchema } from '$lib/models/parameter';
import { FlowSchema } from '$lib/models/flow';
import { LoopSchema } from '$lib/models/loop';
import { AuxiliarySchema } from '$lib/models/auxiliary';
import { RuleSchema } from '$lib/models/rule';

export const SystemSchema = z.object({
	version: z.string().default('1.0'),
	name: z.string().min(1),
	url: z.string().url().optional(),
	updatedAt: z.string().datetime().optional(),
	dt: z.number().positive().default(1),
	runtime: z.number().positive().optional(),
	integrator: z.enum(['euler', 'rk4']).optional(),
	stocks: z.record(z.string().uuid(), StockSchema),
	parameters: z.record(z.string().uuid(), ParameterSchema),
	flows: z.record(z.string().uuid(), FlowSchema),
	loops: z.record(z.string().uuid(), LoopSchema),
	auxiliaries: z.record(z.string().uuid(), AuxiliarySchema),
	rules: z.record(z.string().uuid(), RuleSchema),
});

export type System = z.infer<typeof SystemSchema>;
