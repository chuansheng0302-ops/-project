import dotenv from 'dotenv';
import express from 'express';
import { UNIVERSAL_PROVIDER } from '../shared/providers.js';
import { callJsonProvider, callTextProvider, listProviderModels, testProviderConnection } from './lib/aiClients.js';
import { parseAskResponse } from './lib/askParser.js';
import { searchPapers } from './lib/paperSearch.js';
import { buildAskPrompt, buildComparisonPrompt, buildOrganizationPrompt, buildSummaryPrompt } from './lib/prompts.js';
import { comparisonSchema, organizationSchema, summarySchema } from './lib/schemas.js';

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 3000);

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  return next();
});

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'paper-reading-assistant-api' });
});

app.post('/api/papers/search', async (req, res) => {
  const { direction = '', needs = '', limit = 8, runtimeConfig = {} } = req.body || {};

  if (!String(direction).trim() && !String(needs).trim()) {
    return res.status(400).json({ error: 'direction or needs is required' });
  }

  try {
    const papers = await searchPapers({
      direction,
      needs,
      limit: Math.min(Number(limit) || 8, 12),
      runtimeConfig
    });
    return res.json({ ok: true, papers });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'paper search failed' });
  }
});

app.post('/api/assistant/list-models', async (req, res) => {
  const runtimeConfig = req.body?.runtimeConfig || {};

  try {
    const models = await listProviderModels(UNIVERSAL_PROVIDER.id, runtimeConfig);
    return res.json({ ok: true, results: [{ provider: UNIVERSAL_PROVIDER.id, ok: true, status: 'connected', models }] });
  } catch (error) {
    const message = error?.message || 'Model list failed';
    const status = message.startsWith('Missing ') ? 'missing_config' : 'failed';
    return res.status(207).json({ ok: false, results: [{ provider: UNIVERSAL_PROVIDER.id, ok: false, status, message, models: [] }] });
  }
});

app.post('/api/assistant/test-connections', async (req, res) => {
  const runtimeConfig = req.body?.runtimeConfig || {};

  try {
    const result = await testProviderConnection(UNIVERSAL_PROVIDER.id, runtimeConfig);
    return res.json({ ok: true, results: [{ provider: UNIVERSAL_PROVIDER.id, ok: true, status: 'connected', message: result.message }] });
  } catch (error) {
    const message = error?.message || 'Connectivity test failed';
    const status = message.startsWith('Missing ') ? 'missing_config' : 'failed';
    return res.status(207).json({ ok: false, results: [{ provider: UNIVERSAL_PROVIDER.id, ok: false, status, message }] });
  }
});

app.post('/api/assistant/read', async (req, res) => {
  const { direction = '', needs = '', stage = 'reproduction', selectedPaper, runtimeConfig = {} } = req.body || {};
  if (!selectedPaper) {
    return res.status(400).json({ error: 'selectedPaper is required' });
  }

  try {
    const result = await callJsonProvider({
      provider: UNIVERSAL_PROVIDER.id,
      schema: summarySchema,
      runtimeConfig,
      prompt: buildSummaryPrompt({
        selectedPaper,
        direction,
        needs,
        stage,
        provider: UNIVERSAL_PROVIDER.id
      })
    });

    return res.json({ provider: UNIVERSAL_PROVIDER.id, ...result });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'assistant read failed' });
  }
});

app.post('/api/assistant/compare', async (req, res) => {
  const { direction = '', needs = '', stage = 'reproduction', comparePapers = [], runtimeConfig = {} } = req.body || {};
  if (!comparePapers.length) {
    return res.status(400).json({ error: 'comparePapers is required' });
  }

  try {
    const result = await callJsonProvider({
      provider: UNIVERSAL_PROVIDER.id,
      schema: comparisonSchema,
      runtimeConfig,
      prompt: buildComparisonPrompt({
        comparePapers,
        direction,
        needs,
        stage,
        provider: UNIVERSAL_PROVIDER.id
      })
    });

    return res.json({ provider: UNIVERSAL_PROVIDER.id, ...result });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'assistant compare failed' });
  }
});

app.post('/api/assistant/organize', async (req, res) => {
  const {
    direction = '',
    needs = '',
    stage = 'reproduction',
    selectedPaper,
    comparePapers = [],
    allPapers = [],
    runtimeConfig = {}
  } = req.body || {};

  if (!selectedPaper) {
    return res.status(400).json({ error: 'selectedPaper is required' });
  }

  try {
    const result = await callJsonProvider({
      provider: UNIVERSAL_PROVIDER.id,
      schema: organizationSchema,
      runtimeConfig,
      prompt: buildOrganizationPrompt({
        comparePapers,
        allPapers,
        direction,
        needs,
        stage,
        provider: UNIVERSAL_PROVIDER.id
      })
    });

    return res.json({ provider: UNIVERSAL_PROVIDER.id, ...result });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'assistant organize failed' });
  }
});

app.post('/api/assistant/ask', async (req, res) => {
  const {
    direction = '',
    needs = '',
    stage = 'reproduction',
    question = '',
    pageContext = 'reading',
    selectedPaper,
    comparePapers = [],
    history = [],
    runtimeConfig = {}
  } = req.body || {};

  if (!selectedPaper) {
    return res.status(400).json({ error: 'selectedPaper is required' });
  }

  if (!question.trim()) {
    return res.status(400).json({ error: 'question is required' });
  }

  try {
    const rawText = await callTextProvider({
      provider: UNIVERSAL_PROVIDER.id,
      runtimeConfig,
      prompt: buildAskPrompt({
        selectedPaper,
        comparePapers,
        direction,
        needs,
        stage,
        provider: UNIVERSAL_PROVIDER.id,
        question,
        pageContext,
        history
      })
    });

    const result = parseAskResponse(rawText);
    return res.json({ provider: UNIVERSAL_PROVIDER.id, ...result });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'assistant ask failed' });
  }
});

app.listen(port, () => {
  console.log(`paper-reading-assistant-api listening on http://localhost:${port}`);
});


