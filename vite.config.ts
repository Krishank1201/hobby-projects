import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { createAiRouter } from './server/aiRouter.ts';
import type { FlavorRequest } from './src/engine/flavorTypes.ts';

const MAX_BODY_BYTES = 4096;

function flavorApiPlugin(env: Record<string, string>): Plugin {
  const generateFlavor = createAiRouter({
    groqApiKey: env.GROQ_API_KEY,
    groqModels: (env.GROQ_MODELS ?? '')
      .split(',')
      .map((model) => model.trim())
      .filter(Boolean),
    geminiApiKey: env.GEMINI_API_KEY,
    geminiModel: env.GEMINI_MODEL?.trim() ?? '',
  });

  return {
    name: 'flavor-api',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        if (request.url?.split('?')[0] !== '/api/flavor') {
          next();
          return;
        }

        if (request.method !== 'POST') {
          response.statusCode = 405;
          response.setHeader('Allow', 'POST');
          response.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        const contentLength = Number(request.headers['content-length'] ?? 0);
        if (contentLength > MAX_BODY_BYTES) {
          response.statusCode = 413;
          response.end(JSON.stringify({ error: 'Request body is too large' }));
          return;
        }

        try {
          const chunks: Buffer[] = [];
          let size = 0;
          for await (const chunk of request) {
            const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
            size += buffer.byteLength;
            if (size > MAX_BODY_BYTES) {
              response.statusCode = 413;
              response.end(JSON.stringify({ error: 'Request body is too large' }));
              return;
            }
            chunks.push(buffer);
          }

          let body: unknown;
          try {
            body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          } catch {
            response.statusCode = 400;
            response.end(JSON.stringify({ error: 'Request body must be valid JSON' }));
            return;
          }

          const input = validateFlavorRequest(body);
          if (!input) {
            response.statusCode = 400;
            response.end(JSON.stringify({ error: 'Invalid flavor request' }));
            return;
          }

          const result = await generateFlavor(input);
          response.statusCode = 200;
          response.setHeader('Content-Type', 'application/json; charset=utf-8');
          response.end(JSON.stringify(result));
        } catch (error) {
          if (response.headersSent) {
            next(error);
            return;
          }
          response.statusCode = 400;
          response.setHeader('Content-Type', 'application/json; charset=utf-8');
          response.end(JSON.stringify({
            error: error instanceof Error ? error.message : 'Invalid request',
          }));
        }
      });
    },
  };
}

function validateFlavorRequest(value: unknown): FlavorRequest | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const body = value as Record<string, unknown>;
  const allowedEvents = ['BANTER', 'BLUFF_TELL', 'XRAY_DEBRIEF'];
  if (
    typeof body.eventType !== 'string' ||
    !allowedEvents.includes(body.eventType) ||
    typeof body.archetypeId !== 'string' ||
    typeof body.mood !== 'string' ||
    typeof body.roundSummary !== 'string'
  ) {
    return undefined;
  }

  const input: FlavorRequest = {
    eventType: body.eventType as FlavorRequest['eventType'],
    archetypeId: body.archetypeId.trim(),
    mood: body.mood.trim(),
    roundSummary: body.roundSummary.trim(),
  };
  const compactInput = JSON.stringify(input);
  if (
    !input.archetypeId ||
    !input.mood ||
    input.archetypeId.length > 64 ||
    input.mood.length > 64 ||
    input.roundSummary.length > 400 ||
    compactInput.length > 600
  ) {
    return undefined;
  }
  return input;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), flavorApiPlugin(env)],
  };
});
