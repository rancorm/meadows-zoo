import { z } from 'zod';

export const ParameterSchema = z.object({
	id: z.string().uuid(),
	name: z.string().min(1),
	label: z.string().min(1).optional(),
	value: z.number().finite(),
	units: z.string().min(1).optional(),
	x: z.number().finite().optional(),
	y: z.number().finite().optional(),
});

export type Parameter = z.infer<typeof ParameterSchema>;
