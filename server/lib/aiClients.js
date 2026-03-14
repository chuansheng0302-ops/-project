import { PROVIDER_LABELS } from '../../shared/providers.js';
import { parseJsonResponse } from './json.js';

const DEFAULT_UNIVERSAL_BASE_URL = process.env.UNIVERSAL_BASE_URL || process.env.OPENAI_BASE_URL || 'https://api.openai.com';
const DEFAULT_UNIVERSAL_MODEL = process.env.UNIVERSAL_MODEL || process.env.OPENAI_CHATGPT_MODEL || 'gpt-4.1-mini';
const SYSTEM_INSTRUCTION = 'You are a paper reading assistant. Return JSON only. Write all user-facing text in Simplified Chinese.';
const CONNECTION_TEST_TIMEOUT_MS = Number(process.env.CONNECTION_TEST_TIMEOUT_MS || 30000);
const REQUEST_RETRY_COUNT = Number(process.env.UNIVERSAL_REQUEST_RETRY_COUNT || 2);

function normalizeBaseUrl(value) {
  return String(value || '').trim().replace(/\/$/, '').replace(/\/v1$/i, '');
}

function sanitizeProviderConfig(providerConfig = {}) {
  return Object.fromEntries(
    Object.entries(providerConfig).filter(([, value]) => String(value || '').trim())
  );
}

function getUniversalConfig(runtimeConfig = {}) {
  const runtimeUniversal = sanitizeProviderConfig(runtimeConfig.universal);
  const apiKey = runtimeUniversal.apiKey || process.env.UNIVERSAL_API_KEY || process.env.OPENAI_API_KEY;
  const baseUrl = normalizeBaseUrl(runtimeUniversal.baseUrl || DEFAULT_UNIVERSAL_BASE_URL);
  const model = runtimeUniversal.model || process.env.UNIVERSAL_MODEL || DEFAULT_UNIVERSAL_MODEL;

  if (!apiKey) {
    throw new Error('Missing UNIVERSAL_API_KEY');
  }

  if (!baseUrl) {
    throw new Error('Missing UNIVERSAL_BASE_URL');
  }

  if (!model) {
    throw new Error('Missing UNIVERSAL_MODEL');
  }

  return { apiKey, baseUrl, model };
}

function buildSchemaGuidance(schema) {
  return [
    'Follow this JSON Schema exactly. Do not include markdown fences or extra commentary.',
    JSON.stringify(schema, null, 2)
  ].join('\n\n');
}

function normalizeModelIds(items) {
  return Array.from(new Set(items.filter(Boolean).map((item) => String(item).replace(/^models\//, '')))).sort();
}

async function readJson(response, fallbackMessage) {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || data.error || fallbackMessage);
  }
  return data;
}

async function requestUniversalChatCompletion({ apiKey, baseUrl, body, signal, fallbackMessage }) {
  let lastError = null;

  for (let attempt = 0; attempt < REQUEST_RETRY_COUNT; attempt += 1) {
    try {
      const response = await fetch(`${baseUrl}/v1/chat/completions`, {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify(body)
      });

      return await readJson(response, fallbackMessage);
    } catch (error) {
      lastError = error;
      if (signal?.aborted) {
        throw error;
      }

      if (attempt < REQUEST_RETRY_COUNT - 1) {
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
    }
  }

  throw lastError || new Error(fallbackMessage);
}

async function repairInvalidJson({ apiKey, baseUrl, model, schema, rawText, parseError }) {
  const repairPrompt = [
    'The following content should be valid JSON, but it is malformed.',
    'Repair it into valid JSON only.',
    'Do not change field meanings. Keep the same language and intent.',
    'Return JSON only. No markdown fences.',
    'Target JSON Schema:',
    JSON.stringify(schema, null, 2),
    `Original parse error: ${parseError.message}`,
    'Malformed content:',
    rawText
  ].join('\n\n');

  const data = await requestUniversalChatCompletion({
    apiKey,
    baseUrl,
    fallbackMessage: 'Universal JSON repair failed',
    body: {
      model,
      temperature: 0,
      response_format: {
        type: 'json_object'
      },
      messages: [
        {
          role: 'system',
          content: SYSTEM_INSTRUCTION
        },
        {
          role: 'user',
          content: repairPrompt
        }
      ]
    }
  });

  const repairedText = data.choices?.[0]?.message?.content || '';
  return parseJsonResponse(repairedText);
}

async function callUniversalJson({ prompt, schema, runtimeConfig }) {
  const { apiKey, baseUrl, model } = getUniversalConfig(runtimeConfig);
  const data = await requestUniversalChatCompletion({
    apiKey,
    baseUrl,
    fallbackMessage: 'Universal request failed',
    body: {
      model,
      temperature: 0,
      response_format: {
        type: 'json_object'
      },
      messages: [
        {
          role: 'system',
          content: SYSTEM_INSTRUCTION
        },
        {
          role: 'user',
          content: `${prompt}\n\n${buildSchemaGuidance(schema)}`
        }
      ]
    }
  });

  const text = data.choices?.[0]?.message?.content || '';

  try {
    return parseJsonResponse(text);
  } catch (parseError) {
    try {
      return await repairInvalidJson({
        apiKey,
        baseUrl,
        model,
        schema,
        rawText: text,
        parseError
      });
    } catch (repairError) {
      throw new Error(`Model returned invalid JSON. Parse error: ${parseError.message}. Repair failed: ${repairError.message}`);
    }
  }
}

async function callUniversalText({ prompt, runtimeConfig }) {
  const { apiKey, baseUrl, model } = getUniversalConfig(runtimeConfig);
  const data = await requestUniversalChatCompletion({
    apiKey,
    baseUrl,
    fallbackMessage: 'Universal text request failed',
    body: {
      model,
      temperature: 0,
      messages: [
        {
          role: 'system',
          content: SYSTEM_INSTRUCTION
        },
        {
          role: 'user',
          content: prompt
        }
      ]
    }
  });

  return data.choices?.[0]?.message?.content || '';
}

async function testUniversalProvider(runtimeConfig) {
  const { apiKey, baseUrl, model } = getUniversalConfig(runtimeConfig);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CONNECTION_TEST_TIMEOUT_MS);

  try {
    await requestUniversalChatCompletion({
      apiKey,
      baseUrl,
      signal: controller.signal,
      fallbackMessage: 'Universal connectivity test failed',
      body: {
        model,
        temperature: 0,
        messages: [
          {
            role: 'user',
            content: 'Reply with OK only.'
          }
        ]
      }
    });

    return {
      provider: 'universal',
      ok: true,
      message: `Connected to ${model}`
    };
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error(`Connection test timed out after ${CONNECTION_TEST_TIMEOUT_MS}ms`);
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function listUniversalModels(runtimeConfig) {
  const { apiKey, baseUrl } = getUniversalConfig({
    universal: {
      ...runtimeConfig.universal,
      model: runtimeConfig.universal?.model || 'placeholder-model'
    }
  });
  const response = await fetch(`${baseUrl}/v1/models`, {
    headers: {
      Authorization: `Bearer ${apiKey}`
    }
  });
  const data = await readJson(response, 'Universal model list failed');
  return normalizeModelIds((data.data || []).map((item) => item.id));
}

export async function callJsonProvider({ provider, schema, prompt, runtimeConfig = {} }) {
  if (provider !== 'universal') {
    const providerLabel = PROVIDER_LABELS[provider] || provider;
    throw new Error(`Unsupported provider: ${providerLabel}`);
  }

  return callUniversalJson({ prompt, schema, runtimeConfig });
}

export async function callTextProvider({ provider, prompt, runtimeConfig = {} }) {
  if (provider !== 'universal') {
    const providerLabel = PROVIDER_LABELS[provider] || provider;
    throw new Error(`Unsupported provider: ${providerLabel}`);
  }

  return callUniversalText({ prompt, runtimeConfig });
}

export async function testProviderConnection(provider, runtimeConfig = {}) {
  if (provider !== 'universal') {
    const providerLabel = PROVIDER_LABELS[provider] || provider;
    throw new Error(`Unsupported provider: ${providerLabel}`);
  }

  return testUniversalProvider(runtimeConfig);
}

export async function listProviderModels(provider, runtimeConfig = {}) {
  if (provider !== 'universal') {
    const providerLabel = PROVIDER_LABELS[provider] || provider;
    throw new Error(`Unsupported provider: ${providerLabel}`);
  }

  return listUniversalModels(runtimeConfig);
}
