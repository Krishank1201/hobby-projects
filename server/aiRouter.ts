import { fallbackLine } from '../src/engine/fallbackLines.ts';

export type FlavorEventType = 'BANTER' | 'BLUFF_TELL' | 'XRAY_DEBRIEF';

export interface FlavorRequest {
  eventType: FlavorEventType;
  archetypeId: string;
  mood: string;
  roundSummary: string;
}

export interface FlavorResponse {
  text: string;
  source: string;
}

interface AiRouterConfig {
  groqApiKey?: string;
  groqModels: string[];
  geminiApiKey?: string;
  geminiModel: string;
}

const DEFAULT_COOLDOWN_MS = 30_000;
const REQUEST_TIMEOUT_MS = 8_000;

export function createAiRouter(config: AiRouterConfig) {
  const models = [...new Set(config.groqModels)];
  const cooldowns = new Map<string, number>();
  let nextGroqIndex = 0;

  return async (input: FlavorRequest): Promise<FlavorResponse> => {
    if (config.groqApiKey && models.length > 0) {
      const startIndex = nextGroqIndex % models.length;
      for (let offset = 0; offset < models.length; offset += 1) {
        const index = (startIndex + offset) % models.length;
        const model = models[index];
        const key = `groq:${model}`;
        if (isCoolingDown(cooldowns, key)) continue;

        nextGroqIndex = (index + 1) % models.length;
        try {
          const text = await requestGroq(config.groqApiKey, model, input);
          clearCooldown(cooldowns, key);
          return { text, source: key };
        } catch (error) {
          setFailureCooldown(cooldowns, key, error);
        }
      }
    }

    if (config.geminiApiKey && config.geminiModel) {
      const key = `gemini:${config.geminiModel}`;
      if (!isCoolingDown(cooldowns, key)) {
        try {
          const text = await requestGemini(
            config.geminiApiKey,
            config.geminiModel,
            input,
          );
          clearCooldown(cooldowns, key);
          return { text, source: key };
        } catch (error) {
          setFailureCooldown(cooldowns, key, error);
        }
      }
    }

    return {
      text: fallbackLine(input),
      source: 'fallback',
    };
  };
}

async function requestGroq(
  apiKey: string,
  model: string,
  input: FlavorRequest,
): Promise<string> {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt(input.eventType) },
        { role: 'user', content: JSON.stringify(input) },
      ],
      max_tokens: input.eventType === 'XRAY_DEBRIEF' ? 110 : 55,
      temperature: 0.8,
    }),
  });
  if (!response.ok) {
    throw new ProviderError(response.status, response.headers.get('retry-after'));
  }

  const result = (await response.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  const text = result.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Groq returned an empty response');
  return text;
}

async function requestGemini(
  apiKey: string,
  model: string,
  input: FlavorRequest,
): Promise<string> {
  const url = new URL(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
  );
  url.searchParams.set('key', apiKey);

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt(input.eventType) }],
      },
      contents: [{ role: 'user', parts: [{ text: JSON.stringify(input) }] }],
      generationConfig: {
        maxOutputTokens: input.eventType === 'XRAY_DEBRIEF' ? 110 : 55,
        temperature: 0.8,
      },
    }),
  });
  if (!response.ok) {
    throw new ProviderError(response.status, response.headers.get('retry-after'));
  }

  const result = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = result.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? '')
    .join('')
    .trim();
  if (!text) throw new Error('Gemini returned an empty response');
  return text;
}

function systemPrompt(eventType: FlavorEventType): string {
  const instructions: Record<FlavorEventType, string> = {
    BANTER: 'Write one punchy in-character line of game banter.',
    BLUFF_TELL: 'Write one brief, subtle observation about a possible bluff.',
    XRAY_DEBRIEF: 'Give a concise, useful debrief of the round and its strategy.',
  };
  return `${instructions[eventType]} Use the supplied JSON as context. No markdown or labels.`;
}

function isCoolingDown(cooldowns: Map<string, number>, key: string): boolean {
  const until = cooldowns.get(key);
  if (until === undefined) return false;
  if (until <= Date.now()) {
    cooldowns.delete(key);
    return false;
  }
  return true;
}

function setFailureCooldown(
  cooldowns: Map<string, number>,
  key: string,
  error: unknown,
): void {
  const delay = error instanceof ProviderError && error.status === 429
    ? retryAfterMilliseconds(error.retryAfter)
    : DEFAULT_COOLDOWN_MS;
  cooldowns.set(key, Date.now() + delay);
}

function retryAfterMilliseconds(value: string | null): number {
  if (value) {
    const seconds = Number(value);
    if (Number.isFinite(seconds) && seconds >= 0) {
      return seconds * 1000;
    }
    const date = Date.parse(value);
    if (Number.isFinite(date)) return Math.max(0, date - Date.now());
  }
  return DEFAULT_COOLDOWN_MS;
}

function clearCooldown(cooldowns: Map<string, number>, key: string): void {
  cooldowns.delete(key);
}

class ProviderError extends Error {
  constructor(
    readonly status: number,
    readonly retryAfter: string | null,
  ) {
    super(`AI provider returned HTTP ${status}`);
  }
}
