import { z } from 'zod';

export const RuleSchema = z.object({
	id: z.string().uuid(),
	name: z.string().min(1),
	expression: z.string(),
	enabled: z.boolean().default(true),
});

export type Rule = z.infer<typeof RuleSchema>;
