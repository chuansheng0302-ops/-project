import { DEFAULT_PROVIDER_ROUTING, PROVIDER_IDS, UNIVERSAL_PROVIDER } from '../../shared/providers.js';
import { buildRuntimeConfigPayload, getApiBase } from './runtimeConfig';

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function postJson(path, body) {
  const apiBase = getApiBase();
  const response = await fetch(`${apiBase}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  const text = await response.text();
  let data = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || `API request failed: ${response.status}` };
  }

  if (!response.ok && response.status !== 207) {
    throw new Error(data.error || `API request failed: ${response.status}`);
  }

  return data;
}

function buildMockComparison(comparePapers) {
  if (comparePapers.length < 2) {
    return {
      highlights: ['至少选择两篇论文后，系统才会生成更有意义的差异分析。'],
      providerComment: '当前使用 mock 规则生成对比结论。'
    };
  }

  const newest = [...comparePapers].sort((a, b) => b.year - a.year)[0];
  const easiest = [...comparePapers].sort((a, b) => a.difficultyLevel - b.difficultyLevel)[0];
  const bestBaseline = comparePapers.find((paper) => paper.suitableFor.includes('baseline')) ?? comparePapers[0];
  const bestMethod = comparePapers.find((paper) => paper.suitableFor.includes('方法借鉴')) ?? comparePapers[0];

  return {
    highlights: [
      `最适合先复现的是《${bestBaseline.title}》，因为它的 baseline 属性最强。`,
      `最适合方法借鉴的是《${bestMethod.title}》，更容易拆出可迁移的模块。`,
      `如果你想先入门，优先看《${easiest.title}》。`,
      `如果你想补近年趋势，优先看《${newest.title}》。`
    ],
    providerComment: '当前由 mock 规则生成；切到 API 模式后会统一走万能接口生成更完整的对比解读。'
  };
}

function buildMockReadingOrder(allPapers, stage) {
  const score = (paper) => {
    if (stage === 'beginner') return paper.difficultyLevel * 10 - (paper.suitableFor.includes('baseline') ? 8 : 0);
    if (stage === 'reproduction') return (paper.suitableFor.includes('baseline') ? -10 : 0) - (paper.openSource === '是' ? 6 : 0) + paper.difficultyLevel * 4;
    if (stage === 'proposal') return (paper.suitableFor.includes('方法借鉴') ? -8 : 0) + paper.difficultyLevel * 3 - paper.year / 1000;
    return (paper.suitableFor.includes('related work') ? -10 : 0) + paper.difficultyLevel * 2 - paper.year / 1000;
  };

  return [...allPapers]
    .sort((a, b) => score(a) - score(b))
    .slice(0, 4)
    .map((paper, index) => ({
      id: paper.id,
      order: index + 1,
      title: paper.title,
      reason: paper.summary.stageAdvice[stage]
    }));
}

function buildMockNotes(selectedPaper, stage) {
  return [
    `研究问题：${selectedPaper.summary.oneLiner}`,
    `为什么现在读：${selectedPaper.summary.stageAdvice[stage]}`,
    `核心创新：${selectedPaper.summary.innovations[0]}`,
    `方法主线：${selectedPaper.summary.methodSteps.join(' -> ')}`,
    `实验结论：${selectedPaper.summary.experiments[0]}`,
    `建议动作：${selectedPaper.summary.noteFocus}`
  ];
}

function buildMockTable(comparePapers) {
  return comparePapers.map((paper) => ({
    id: paper.id,
    year: paper.year,
    method: paper.title,
    datasets: paper.datasets.join(' / '),
    openSource: paper.openSource,
    pros: paper.summary.strengths[0],
    cons: paper.summary.weaknesses[0]
  }));
}

function buildMockPaperReading(selectedPaper, stage) {
  return {
    provider: UNIVERSAL_PROVIDER.id,
    oneLiner: selectedPaper.summary.oneLiner,
    abstractZh: selectedPaper.summary.abstractZh,
    innovations: selectedPaper.summary.innovations,
    methodSteps: selectedPaper.summary.methodSteps,
    experiments: selectedPaper.summary.experiments,
    stageDecision: {
      label: selectedPaper.summary.stageAdvice[stage].includes('不建议') ? '建议后读' : '适合当前阶段',
      detail: selectedPaper.summary.stageAdvice[stage]
    },
    fitTags: selectedPaper.suitableFor,
    providerComment: '当前由万能接口统一负责论文帮读、对比分析与阅读组织。'
  };
}

function buildMockAskAnswer({ selectedPaper, comparePapers, stage, question, pageContext }) {
  const normalizedQuestion = String(question || '').toLowerCase();
  const glossaryPool = [selectedPaper, ...comparePapers]
    .flatMap((paper) => paper.readingGuide?.glossary || [])
    .filter((item, index, items) => items.findIndex((target) => target.term === item.term) === index);

  const glossaryHit = glossaryPool.find((item) => normalizedQuestion.includes(item.term.toLowerCase()));
  const compareTarget = comparePapers.find((paper) => paper.id !== selectedPaper.id) ?? comparePapers[0];

  if (glossaryHit) {
    return {
      answer: `${glossaryHit.term} 在这篇论文里指的是：${glossaryHit.explanation}`,
      whyItMatters: '术语一旦搞清楚，方法图和实验表里很多关键信息就会连起来，不容易只停留在名词层面。',
      sourcePointer: selectedPaper.readingGuide.originalFocus[0],
      suggestedNextQuestions: selectedPaper.readingGuide.followUpQuestions.slice(0, 3),
      relatedTerms: glossaryPool.slice(0, 3)
    };
  }

  if ((normalizedQuestion.includes('差') || normalizedQuestion.includes('区别')) && compareTarget) {
    return {
      answer: `如果拿《${selectedPaper.title}》和《${compareTarget.title}》相比，最核心的区别是：${selectedPaper.positioning.differentFromOthers}`,
      whyItMatters: '论文学习里最容易卡住的不是单篇内容，而是不知道它和别的方法到底差在路线、目标还是代价上。',
      sourcePointer: '建议回原文先看方法图，再对照主结果表看两篇论文真正比较的维度。',
      suggestedNextQuestions: [
        `如果我只读一节，${selectedPaper.title} 最该先看哪一节？`,
        `${selectedPaper.title} 适不适合我当前阶段先复现？`,
        `${compareTarget.title} 更适合作为第几篇读？`
      ],
      relatedTerms: glossaryPool.slice(0, 3)
    };
  }

  if (normalizedQuestion.includes('复现') || normalizedQuestion.includes('代码') || normalizedQuestion.includes('卡住')) {
    const fit = selectedPaper.taskFit.find((item) => item.label === '快速复现') ?? selectedPaper.taskFit[0];
    return {
      answer: `${selectedPaper.title}${fit.recommended ? '适合' : '不太适合'}你当前直接复现。原因是：${fit.reason}`,
      whyItMatters: '复现前先判断门槛和收益，能避免把时间花在不适合当前阶段的论文上。',
      sourcePointer: '建议回原文看实验设置、实现细节和开源仓库说明，优先确认输入尺寸、训练配置和评测指标。',
      suggestedNextQuestions: [
        '这篇论文复现时最关键的模块是什么？',
        '如果我设备一般，先简化哪一部分？',
        '这篇和 baseline 相比多出来的工作量是什么？'
      ],
      relatedTerms: glossaryPool.slice(0, 3)
    };
  }

  if (normalizedQuestion.includes('先看') || normalizedQuestion.includes('哪一节') || normalizedQuestion.includes('原文')) {
    return {
      answer: `如果你只想先抓主线，建议先看：${selectedPaper.readingGuide.originalFocus[0]}`,
      whyItMatters: '先看最关键的一节，能让你快速建立主线，后面再读实验和细节时不容易迷路。',
      sourcePointer: selectedPaper.readingGuide.originalFocus[0],
      suggestedNextQuestions: selectedPaper.readingGuide.followUpQuestions.slice(0, 3),
      relatedTerms: glossaryPool.slice(0, 3)
    };
  }

  return {
    answer: pageContext === 'insights'
      ? `如果从对比视角看，《${selectedPaper.title}》最值得记住的是：${selectedPaper.positioning.differentFromOthers}`
      : `${selectedPaper.title} 这篇论文最值得先抓住的是：${selectedPaper.understanding.problem} ${selectedPaper.understanding.method}`,
    whyItMatters: stage === 'reproduction'
      ? '你当前在复现期，先抓清楚问题和主线，后面决定要不要跑代码才更稳。'
      : '先把问题、方法和价值连起来，后面读实验和原文时会更有方向感。',
    sourcePointer: selectedPaper.readingGuide.originalFocus[0],
    suggestedNextQuestions: selectedPaper.readingGuide.followUpQuestions.slice(0, 3),
    relatedTerms: glossaryPool.slice(0, 3)
  };
}

export async function generateAssistantOutputs({
  mode,
  selectedPaper,
  comparePapers,
  allPapers,
  direction,
  needs,
  stage,
  runtimeSettings
}) {
  if (!selectedPaper) {
    throw new Error('No paper selected');
  }

  if (mode === 'api') {
    const runtimeConfig = buildRuntimeConfigPayload(runtimeSettings);
    const basePayload = { direction, needs, stage, providers: DEFAULT_PROVIDER_ROUTING, runtimeConfig };
    const [paperReading, comparison, organization] = await Promise.all([
      postJson('/api/assistant/read', { ...basePayload, selectedPaper }),
      postJson('/api/assistant/compare', { ...basePayload, comparePapers }),
      postJson('/api/assistant/organize', { ...basePayload, selectedPaper, comparePapers, allPapers })
    ]);

    return {
      paperReading,
      comparison,
      readingOrder: organization.readingOrder,
      notes: organization.notes,
      tableRows: organization.tableRows,
      meta: {
        mode: 'api',
        contract: ['/api/assistant/read', '/api/assistant/compare', '/api/assistant/organize'],
        providerRouting: DEFAULT_PROVIDER_ROUTING
      }
    };
  }

  await wait(450);

  return {
    paperReading: buildMockPaperReading(selectedPaper, stage),
    comparison: buildMockComparison(comparePapers),
    readingOrder: buildMockReadingOrder(allPapers, stage),
    notes: buildMockNotes(selectedPaper, stage),
    tableRows: buildMockTable(comparePapers),
    meta: {
      mode: 'mock',
      contract: ['/api/assistant/read', '/api/assistant/compare', '/api/assistant/organize'],
      providerRouting: DEFAULT_PROVIDER_ROUTING
    }
  };
}

export async function askPaperQuestion({
  mode,
  selectedPaper,
  comparePapers,
  direction,
  needs,
  stage,
  question,
  pageContext,
  history,
  runtimeSettings
}) {
  if (!selectedPaper) {
    throw new Error('No paper selected');
  }

  if (mode === 'api') {
    return postJson('/api/assistant/ask', {
      direction,
      needs,
      stage,
      question,
      pageContext,
      selectedPaper,
      comparePapers,
      history,
      runtimeConfig: buildRuntimeConfigPayload(runtimeSettings)
    });
  }

  await wait(280);
  return buildMockAskAnswer({ selectedPaper, comparePapers, stage, question, pageContext });
}

export async function testProviderConnections(runtimeSettings) {
  return postJson('/api/assistant/test-connections', {
    providers: PROVIDER_IDS,
    runtimeConfig: buildRuntimeConfigPayload(runtimeSettings)
  });
}

export async function listProviderModels(runtimeSettings) {
  return postJson('/api/assistant/list-models', {
    providers: PROVIDER_IDS,
    runtimeConfig: buildRuntimeConfigPayload(runtimeSettings)
  });
}

export async function searchPapers({ mode, direction, needs, runtimeSettings, limit = 8 }) {
  if (mode !== 'api') {
    return { ok: true, papers: [] };
  }

  return postJson('/api/papers/search', {
    direction,
    needs,
    limit,
    runtimeConfig: buildRuntimeConfigPayload(runtimeSettings)
  });
}

export function getAssistantApiHint(mode, apiBase) {
  const backendHint = apiBase
    ? `当前使用自定义代理地址：${apiBase}。`
    : '默认直接走同源 /api 代理，通常不用额外填写项目后端地址。';

  if (mode !== 'api') {
    return `当前处于内部调试模式，但用户界面只保留统一 API 接口配置。${backendHint}`;
  }

  return `现在只需要填写 API 地址、API Key 和 Model。${backendHint}`;
}
