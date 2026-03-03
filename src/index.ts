import { createAgent } from '@lucid-agents/core';
import { createAgentApp } from '@lucid-agents/hono';
import { http } from '@lucid-agents/http';
import { payments, paymentsFromEnv } from '@lucid-agents/payments';
import { z } from 'zod';
import { suggestPrice } from './pricer';

const agent = await createAgent({
  name: 'bounty-pricer',
  version: '1.0.0',
  description: 'Bounty price suggestion API',
})
  .use(http())
  .use(payments({ config: paymentsFromEnv() }))
  .build();

const { app, addEntrypoint } = await createAgentApp(agent);

addEntrypoint({
  key: 'suggest',
  description: 'Analyze task description and suggest optimal USDC bounty price',
  price: '0.002',
  input: z.object({ description: z.string().min(1) }),
  output: z.object({
    suggested: z.object({
      low: z.number(),
      mid: z.number(),
      high: z.number(),
      recommended: z.number(),
    }),
    reasoning: z.string(),
    complexity: z.object({
      score: z.number(),
      factors: z.array(z.string()),
    }),
    confidence: z.number(),
  }),
  handler: async (ctx) => {
    return { output: suggestPrice(ctx.input.description) };
  },
});

const port = Number(process.env.PORT ?? 3000);
const server = Bun.serve({ port, fetch: app.fetch });
console.log(`Bounty Price Suggester running at http://${server.hostname}:${server.port}`);
