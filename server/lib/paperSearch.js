import { UNIVERSAL_PROVIDER } from '../../shared/providers.js';
import { callJsonProvider } from './aiClients.js';
import { buildSearchLocalizationPrompt } from './prompts.js';
import { searchLocalizationSchema } from './schemas.js';

const SEMANTIC_SCHOLAR_API = 'https://api.semanticscholar.org/graph/v1/paper/search';
const ARXIV_API = 'https://export.arxiv.org/api/query';
const DEFAULT_SEARCH_LIMIT = 8;
const MIN_FALLBACK_RESULTS = 3;

const QUERY_ALIASES = [
  { terms: ['视觉大模型', '视觉语言模型', 'vlm', 'vision language model'], query: 'vision language model' },
  { terms: ['多模态大模型', 'mllm', 'multimodal large language model'], query: 'multimodal large language model' },
  { terms: ['多模态', 'multimodal'], query: 'multimodal' },
  { terms: ['人体姿态估计', 'pose estimation', 'human pose estimation'], query: 'human pose estimation' },
  { terms: ['目标检测', 'object detection'], query: 'object detection' },
  { terms: ['语义分割', 'semantic segmentation'], query: 'semantic segmentation' },
  { terms: ['检索增强生成', 'rag', 'retrieval augmented generation'], query: 'retrieval augmented generation' },
  { terms: ['文档理解', 'document understanding'], query: 'document understanding' },
  { terms: ['遥感', 'remote sensing'], query: 'remote sensing' },
  { terms: ['医学影像', 'medical imaging'], query: 'medical imaging' },
  { terms: ['视觉问答', 'vqa', 'visual question answering'], query: 'visual question answering' },
  { terms: ['视频理解', 'video understanding'], query: 'video understanding' },
  { terms: ['图像生成', 'image generation'], query: 'image generation' },
  { terms: ['baseline'], query: 'baseline' },
  { terms: ['综述', 'survey', 'review'], query: 'survey' },
  { terms: ['复现', 'reproduction', 'reproduce'], query: 'reproducible' },
  { terms: ['实时', '部署', 'real-time', 'deployment'], query: 'real-time efficient' },
  { terms: ['长上下文', 'long context'], query: 'long context' }
];

const DATASET_PATTERNS = [
  'COCO',
  'MPII',
  'PoseTrack',
  'ImageNet',
  'CIFAR',
  'ADE20K',
  'Cityscapes',
  'LVIS',
  'DocVQA',
  'TextVQA',
  'ChartQA',
  'MMLU',
  'MMMU',
  'VQAv2',
  'ScienceQA'
];

function cleanText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function unique(items) {
  return Array.from(new Set(items.filter(Boolean)));
}

function shorten(text, fallback = '') {
  const normalized = cleanText(text);
  if (!normalized) {
    return fallback;
  }

  return normalized.length > 180 ? `${normalized.slice(0, 177)}...` : normalized;
}

function extractAsciiTokens(text) {
  return cleanText(text)
    .toLowerCase()
    .match(/[a-z0-9.+-]{2,}/g) || [];
}

function matchAliasQueries(text) {
  const normalized = cleanText(text).toLowerCase();
  return unique(
    QUERY_ALIASES
      .filter(({ terms }) => terms.some((term) => normalized.includes(term.toLowerCase())))
      .map(({ query }) => query)
  );
}

function buildKeywordQuery(text) {
  const aliasQueries = matchAliasQueries(text);
  const asciiTokens = extractAsciiTokens(text).filter(
    (token) => !aliasQueries.some((query) => query.includes(token))
  );

  return unique([...aliasQueries, ...asciiTokens]).join(' ');
}

function buildSearchQueries(direction, needs) {
  const combined = cleanText(`${direction} ${needs}`);
  const directionQuery = buildKeywordQuery(direction);
  const needsQuery = buildKeywordQuery(needs);
  const combinedQuery = buildKeywordQuery(combined);

  const queries = unique([
    cleanText([directionQuery, needsQuery].filter(Boolean).join(' ')),
    combinedQuery,
    directionQuery,
    needsQuery
  ]).filter(Boolean);

  if (!queries.length && combined) {
    queries.push(combined);
  }

  return queries.slice(0, 4);
}

function inferRoute(text) {
  const normalized = cleanText(text).toLowerCase();

  if (/(vision language|multimodal|llm|gpt|clip|llava|transformer|vit)/i.test(normalized)) {
    return {
      id: 'vlm',
      label: '视觉语言 / 大模型路线',
      description: '更偏预训练、跨模态对齐和通用表示能力。'
    };
  }

  if (/(retrieval|rag|search|index|knowledge|memory)/i.test(normalized)) {
    return {
      id: 'retrieval',
      label: '检索增强路线',
      description: '更偏文献检索、知识组织和外部记忆增强。'
    };
  }

  if (/(real-time|efficient|latency|deployment|mobile|edge)/i.test(normalized)) {
    return {
      id: 'efficient',
      label: '高效部署路线',
      description: '更偏速度、延迟和落地部署成本。'
    };
  }

  if (/(pose estimation|segmentation|detection|tracking|heatmap)/i.test(normalized)) {
    return {
      id: 'vision-task',
      label: '经典视觉任务路线',
      description: '更偏任务定义、模型结构和标准 benchmark 对比。'
    };
  }

  return {
    id: 'general',
    label: '通用研究路线',
    description: '更偏问题定义、方法设计和实验验证。'
  };
}

function inferDatasets(text) {
  const normalized = cleanText(text);
  const datasets = DATASET_PATTERNS.filter((name) => new RegExp(`\\b${name}\\b`, 'i').test(normalized));
  return datasets.length ? datasets : ['待确认'];
}

function inferSuitableFor(text, hasPdf) {
  const normalized = cleanText(text).toLowerCase();
  const result = ['方法借鉴'];

  if (/(survey|review|taxonomy|overview)/i.test(normalized)) {
    result.push('related work');
  }

  if (/(benchmark|dataset|corpus|evaluation)/i.test(normalized)) {
    result.push('数据集参考');
  }

  if (/(baseline|framework|pipeline|architecture|training|system)/i.test(normalized) || hasPdf) {
    result.push('baseline');
  }

  if (/(real-time|efficient|deployment|latency|mobile)/i.test(normalized)) {
    result.push('工程部署参考');
  }

  return unique(result);
}

function inferDifficulty(text) {
  const normalized = cleanText(text).toLowerCase();

  if (/(survey|review|tutorial|overview|baseline)/i.test(normalized)) {
    return 1;
  }

  if (/(theorem|formal|proof|optimization|alignment|pretraining)/i.test(normalized)) {
    return 3;
  }

  return 2;
}

function buildPositioning(title, abstract, route, year) {
  return {
    role: route.id === 'vlm' ? '前沿方向论文' : route.id === 'efficient' ? '工程导向论文' : '方法论文',
    fieldLine: `${title} 更接近 ${route.label}，发布时间为 ${year || '未知'} 年。`,
    differentFromOthers: shorten(
      abstract,
      `这篇论文围绕《${title}》对应的问题展开，更值得先抓住它在 ${route.label} 里的位置。`
    )
  };
}

function buildUnderstanding(title, abstract, route) {
  const lead = shorten(abstract, `这篇论文聚焦《${title}》对应的问题。`);

  return {
    problem: `它主要在回答什么问题：${lead}`,
    method: `建议先把它当作一篇 ${route.label} 论文来读，先看方法主线，再确认关键模块。`,
    evidence: '优先看主结果表、消融实验和作者自己强调的结论，确认改进到底来自哪里。',
    coreIdea: lead,
    biggestAdvantage: route.id === 'efficient' ? '更适合从可部署性和成本角度理解。' : '更适合快速建立该方向的主线直觉。',
    tradeoff: '仍然需要回到原文确认实验设置、复现细节和真实适用边界。'
  };
}

function buildDesignMotivation(title, route) {
  return [
    `作者试图围绕《${title}》给出一条更清晰的 ${route.label} 解法。`,
    '阅读时先确认它到底替代了什么旧方案，以及它真正缓解的具体痛点。'
  ];
}

function buildExperimentQuestions(datasets) {
  const datasetHint = datasets[0] === '待确认' ? '主结果表' : `${datasets.join(' / ')} 数据集结果`;

  return [
    {
      question: '作者到底想证明什么？',
      setup: `先看 ${datasetHint} 和主结果对比。`,
      takeaway: '优先判断它是在证明精度更高、速度更快，还是在某类场景下更稳定。'
    },
    {
      question: '提升主要来自哪里？',
      setup: '再看消融实验和关键模块说明。',
      takeaway: '不要只看一个数字，而是看核心贡献是否稳定成立。'
    }
  ];
}

function buildTaskFit(suitableFor, hasPdf, difficultyLevel) {
  const isEasy = difficultyLevel <= 1;

  return [
    {
      label: '入门论文',
      recommended: isEasy,
      reason: isEasy ? '结构相对清晰，适合作为方向入门。' : '建议先读 1-2 篇基础论文再读它。'
    },
    {
      label: 'baseline',
      recommended: suitableFor.includes('baseline'),
      reason: suitableFor.includes('baseline') ? '适合作为当前方向的起点方法。' : '更适合作为补充参考，而不是第一个 baseline。'
    },
    {
      label: '快速复现',
      recommended: hasPdf,
      reason: hasPdf ? '至少能拿到全文或 PDF，复现起步更顺。' : '需要先确认代码、数据和实现细节。'
    },
    {
      label: '相关工作',
      recommended: suitableFor.includes('related work'),
      reason: suitableFor.includes('related work') ? '适合放进综述或 related work。' : '更适合作为方法对照，而不是综述主干。'
    },
    {
      label: '工程部署参考',
      recommended: suitableFor.includes('工程部署参考'),
      reason: suitableFor.includes('工程部署参考') ? '更值得从部署可行性和速度角度去看。' : '主要价值不在工程部署。'
    }
  ];
}

function buildReadingGuide(title, route, datasets) {
  const datasetHint = datasets[0] === '待确认' ? '主结果表' : `${datasets.join(' / ')} 结果表`;

  const glossary = route.id === 'vlm'
    ? [
        { term: 'Alignment', explanation: '把不同模态或不同目标对齐到同一表示空间。' },
        { term: 'Instruction tuning', explanation: '让模型更好地理解任务指令和输出格式。' },
        { term: 'Pretraining', explanation: '先用大规模数据学表示，再迁移到当前任务。' }
      ]
    : route.id === 'retrieval'
      ? [
          { term: 'Retriever', explanation: '负责从外部知识或文献库里找相关内容的模块。' },
          { term: 'Index', explanation: '用于组织候选文档并加速检索的数据结构。' },
          { term: 'Reranking', explanation: '对初始结果再排序，筛出更相关的候选。' }
        ]
      : [
          { term: 'Benchmark', explanation: '用来评估方法表现的标准数据集和指标。' },
          { term: 'Ablation', explanation: '拆模块验证每一部分是否真的有贡献。' },
          { term: 'Baseline', explanation: '当前方向中最常用来对比和起步的方法。' }
        ];

  return {
    prerequisites: [
      `先搞清楚 ${route.label} 的基本任务设定。`,
      '先区分这篇论文是在做新方法、数据集、系统，还是综述。'
    ],
    originalFocus: [
      `先看摘要、引言和方法主图，确认《${title}》到底想解决什么问题。`,
      `再看 ${datasetHint}，判断论文真正证明了什么。`
    ],
    followUpQuestions: [
      '这篇论文到底解决了什么问题？',
      '它和我当前在看的其他论文真正差在哪里？',
      '如果我要复现或借鉴，应该先看哪一节？'
    ],
    glossary
  };
}

function buildSummary(title, abstract, route, suitableFor, datasets) {
  const lead = shorten(abstract, `这篇论文围绕《${title}》提出了一套新的研究思路。`);
  const datasetHint = datasets[0] === '待确认' ? '主结果表' : `${datasets.join(' / ')} 结果`;

  return {
    oneLiner: lead,
    abstractZh: lead,
    innovations: [
      shorten(lead, `围绕《${title}》给出了一条更清晰的 ${route.label} 思路。`),
      `阅读时重点确认它在 ${route.label} 上到底引入了什么新的变化。`
    ],
    methodSteps: [
      '先看摘要和引言，确认问题定义。',
      '再看方法主图，抓住最核心的模块和流程。',
      '最后结合主结果表与消融实验判断值不值得深读。'
    ],
    experiments: [
      `优先看 ${datasetHint}。`,
      '重点关注作者强调的核心提升是否稳定存在。'
    ],
    strengths: [route.id === 'efficient' ? '更偏工程可用性。' : '更适合建立该方向的方法主线。'],
    weaknesses: ['仍需回到原文确认实现、数据和实验细节。'],
    stageAdvice: {
      beginner: '先看摘要、引言和方法图，再决定是否深入。',
      reproduction: suitableFor.includes('baseline') ? '可以先作为 baseline 候选。' : '先确认是否有可复现资源再投入时间。',
      proposal: '适合作为方法借鉴或对比参考。',
      survey: suitableFor.includes('related work') ? '适合纳入综述或 related work。' : '更适合作为补充对照。'
    },
    noteFocus: '先判断它对你当前阶段是否有直接帮助，再决定投入多少阅读时间。'
  };
}

function scoreBaseScore(citationCount, year, hasPdf) {
  const currentYear = new Date().getFullYear();
  const recencyBonus = year ? Math.max(0, 6 - Math.min(currentYear - year, 6)) : 0;
  const citationBonus = Math.min(Number(citationCount) || 0, 15);
  const pdfBonus = hasPdf ? 2 : 0;
  return Math.min(96, 76 + citationBonus + recencyBonus + pdfBonus);
}

function buildPaperRecord({
  id,
  title,
  venue,
  year,
  authors,
  abstract,
  url,
  pdfUrl,
  fieldsOfStudy = [],
  citationCount = 0,
  queryContext
}) {
  const normalizedTitle = cleanText(title || 'Untitled Paper');
  const normalizedAbstract = cleanText(abstract);
  const combinedText = cleanText([normalizedTitle, normalizedAbstract, queryContext, ...(fieldsOfStudy || [])].join(' '));
  const route = inferRoute(combinedText);
  const datasets = inferDatasets(combinedText);
  const hasPdf = Boolean(cleanText(pdfUrl));
  const suitableFor = inferSuitableFor(combinedText, hasPdf);
  const difficultyLevel = inferDifficulty(combinedText);
  const tags = unique([queryContext.split(' ')[0], route.label, ...(fieldsOfStudy || []).slice(0, 2)]).slice(0, 3);
  const keywords = unique([
    ...normalizedTitle.split(/[^a-zA-Z0-9\u4e00-\u9fa5+-]+/g).filter((item) => item.length >= 3).slice(0, 8),
    ...tags
  ]);

  return {
    id: cleanText(id) || normalizedTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    title: normalizedTitle,
    venue: cleanText(venue || 'Unknown Venue'),
    year: Number(year) || new Date().getFullYear(),
    authors: (authors || []).map((item) => cleanText(item)).filter(Boolean).slice(0, 6),
    tags: tags.length ? tags : ['论文'],
    keywords: keywords.length ? keywords : ['paper'],
    baseScore: scoreBaseScore(citationCount, year, hasPdf),
    difficultyLevel,
    readingTime: difficultyLevel === 1 ? '20 min' : difficultyLevel === 2 ? '35 min' : '50 min',
    openSource: hasPdf ? '是' : '未知',
    datasets,
    suitableFor,
    route,
    positioning: buildPositioning(normalizedTitle, normalizedAbstract, route, year),
    understanding: buildUnderstanding(normalizedTitle, normalizedAbstract, route),
    designMotivation: buildDesignMotivation(normalizedTitle, route),
    experimentQuestions: buildExperimentQuestions(datasets),
    taskFit: buildTaskFit(suitableFor, hasPdf, difficultyLevel),
    readingGuide: buildReadingGuide(normalizedTitle, route, datasets),
    summary: buildSummary(normalizedTitle, normalizedAbstract, route, suitableFor, datasets),
    source: {
      paperUrl: cleanText(url),
      pdfUrl: cleanText(pdfUrl)
    }
  };
}

async function querySemanticScholar(query, limit) {
  const url = new URL(SEMANTIC_SCHOLAR_API);
  url.searchParams.set('query', query);
  url.searchParams.set('limit', String(limit));
  url.searchParams.set(
    'fields',
    'title,authors,year,venue,abstract,url,openAccessPdf,fieldsOfStudy,citationCount'
  );

  const response = await fetch(url, {
    headers: {
      'User-Agent': 'paper-reading-assistant/0.1'
    }
  });

  if (!response.ok) {
    throw new Error(`Semantic Scholar search failed: ${response.status}`);
  }

  const data = await response.json();
  return (data.data || []).map((item) =>
    buildPaperRecord({
      id: item.paperId,
      title: item.title,
      venue: item.venue,
      year: item.year,
      authors: (item.authors || []).map((author) => author.name),
      abstract: item.abstract,
      url: item.url,
      pdfUrl: item.openAccessPdf?.url,
      fieldsOfStudy: item.fieldsOfStudy || [],
      citationCount: item.citationCount || 0,
      queryContext: query
    })
  );
}

function decodeXml(text) {
  return cleanText(
    String(text || '')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
  );
}

function extractTag(block, tag) {
  const match = block.match(new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return decodeXml(match?.[1] || '');
}

function extractAuthors(block) {
  return [...block.matchAll(/<name>([\s\S]*?)<\/name>/gi)].map((match) => decodeXml(match[1]));
}

function extractCategories(block) {
  return [...block.matchAll(/<category[^>]*term="([^"]+)"/gi)].map((match) => decodeXml(match[1]));
}

function extractPdfUrl(block) {
  const match = block.match(/<link[^>]*title="pdf"[^>]*href="([^"]+)"/i);
  return decodeXml(match?.[1] || '');
}

function buildArxivSearchTerm(query) {
  const aliasPhrases = matchAliasQueries(query);
  const asciiTokens = extractAsciiTokens(query).filter(
    (token) => !aliasPhrases.some((phrase) => phrase.includes(token))
  );
  const clauses = [
    ...aliasPhrases.map((phrase) => `all:"${phrase}"`),
    ...asciiTokens.slice(0, 4).map((token) => `all:${token}`)
  ];

  return clauses.length ? clauses.join(' AND ') : `all:${cleanText(query)}`;
}

async function queryArxiv(query, limit) {
  const url = new URL(ARXIV_API);
  url.searchParams.set('search_query', buildArxivSearchTerm(query));
  url.searchParams.set('start', '0');
  url.searchParams.set('max_results', String(limit));
  url.searchParams.set('sortBy', 'relevance');
  url.searchParams.set('sortOrder', 'descending');

  const response = await fetch(url, {
    headers: {
      'User-Agent': 'paper-reading-assistant/0.1'
    }
  });

  if (!response.ok) {
    throw new Error(`arXiv search failed: ${response.status}`);
  }

  const xml = await response.text();
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/gi)];

  return entries.map((match) => {
    const block = match[1];
    const categories = extractCategories(block);

    return buildPaperRecord({
      id: extractTag(block, 'id'),
      title: extractTag(block, 'title'),
      venue: categories[0] ? `arXiv · ${categories[0]}` : 'arXiv',
      year: Number((extractTag(block, 'published').match(/\d{4}/) || [])[0]),
      authors: extractAuthors(block),
      abstract: extractTag(block, 'summary'),
      url: extractTag(block, 'id'),
      pdfUrl: extractPdfUrl(block),
      fieldsOfStudy: categories,
      citationCount: 0,
      queryContext: query
    });
  });
}

function addCollectedPapers(target, seen, incoming) {
  incoming.forEach((paper) => {
    if (!paper?.id || seen.has(paper.id)) {
      return;
    }

    seen.add(paper.id);
    target.push(paper);
  });
}

async function collectWithSource({ queries, limit, collected, seen, errors, sourceName, searchFn }) {
  for (const query of queries) {
    try {
      const results = await searchFn(query, Math.max(limit, 6));
      addCollectedPapers(collected, seen, results);

      if (collected.length >= limit) {
        return;
      }
    } catch (error) {
      errors.push(error?.message || `${sourceName} search failed`);
    }
  }
}

function hasRuntimeLocalizationConfig(runtimeConfig = {}) {
  const universal = runtimeConfig.universal || {};
  return Boolean(cleanText(universal.apiKey) || cleanText(universal.baseUrl) || cleanText(universal.model));
}

function applyLocalizedFields(papers, localizedItems) {
  const localizedMap = new Map((localizedItems || []).map((item) => [item.id, item]));

  return papers.map((paper) => {
    const localized = localizedMap.get(paper.id);
    if (!localized) {
      return paper;
    }

    return {
      ...paper,
      titleZh: cleanText(localized.titleZh) || paper.titleZh || '',
      summary: {
        ...paper.summary,
        oneLiner: cleanText(localized.oneLinerZh) || paper.summary.oneLiner,
        abstractZh: cleanText(localized.abstractZh) || paper.summary.abstractZh
      },
      positioning: {
        ...paper.positioning,
        fieldLine: cleanText(localized.fieldLineZh) || paper.positioning.fieldLine,
        differentFromOthers: cleanText(localized.differenceZh) || paper.positioning.differentFromOthers
      },
      understanding: {
        ...paper.understanding,
        problem: cleanText(localized.problemZh) || paper.understanding.problem,
        method: cleanText(localized.methodZh) || paper.understanding.method,
        evidence: cleanText(localized.evidenceZh) || paper.understanding.evidence,
        coreIdea: cleanText(localized.coreIdeaZh) || paper.understanding.coreIdea
      }
    };
  });
}

async function localizePapers(papers, { direction, needs, runtimeConfig }) {
  if (!papers.length || !hasRuntimeLocalizationConfig(runtimeConfig)) {
    return papers;
  }

  try {
    const result = await callJsonProvider({
      provider: UNIVERSAL_PROVIDER.id,
      schema: searchLocalizationSchema,
      runtimeConfig,
      prompt: buildSearchLocalizationPrompt({
        papers: papers.slice(0, 8),
        direction,
        needs
      })
    });

    return applyLocalizedFields(papers, result.papers);
  } catch {
    return papers;
  }
}

export async function searchPapers({ direction = '', needs = '', limit = DEFAULT_SEARCH_LIMIT, runtimeConfig = {} }) {
  const queries = buildSearchQueries(direction, needs);

  if (!queries.length) {
    throw new Error('请先输入研究方向或你的需求。');
  }

  const cappedLimit = Math.min(Math.max(Number(limit) || DEFAULT_SEARCH_LIMIT, 1), 12);
  const collected = [];
  const seen = new Set();
  const errors = [];

  await collectWithSource({
    queries,
    limit: cappedLimit,
    collected,
    seen,
    errors,
    sourceName: 'arXiv',
    searchFn: queryArxiv
  });

  if (collected.length < Math.min(MIN_FALLBACK_RESULTS, cappedLimit)) {
    await collectWithSource({
      queries,
      limit: cappedLimit,
      collected,
      seen,
      errors,
      sourceName: 'Semantic Scholar',
      searchFn: querySemanticScholar
    });
  }

  if (!collected.length) {
    const detail = errors[0] ? `：${errors[0]}` : '';
    throw new Error(`没有检索到新论文${detail}`);
  }

  return localizePapers(collected.slice(0, cappedLimit), { direction, needs, runtimeConfig });
}
