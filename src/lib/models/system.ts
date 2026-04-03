export const SystemSchema = z.object({
  stocks: z.record(z.string().uuid(), StockSchema),
  parameters: z.record(z.string().uuid(), ParameterSchema),
  flows: z.record(z.string().uuid(), FlowSchema),
});

export type System = z.infer<typeof SystemSchema>;
