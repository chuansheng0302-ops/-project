import { useEffect, useMemo, useState } from 'react';
import SearchPanel from './components/SearchPanel';
import SettingsPanel from './components/SettingsPanel';
import PaperList from './components/PaperList';
import DetailPanel from './components/DetailPanel';
import InsightPanels from './components/InsightPanels';
import AskDrawer from './components/AskDrawer';
import { papers as mockPapers, stageOptions } from './mockPapers';
import { getPaperDisplayTitle } from './utils/paperText';
import {
  askPaperQuestion,
  generateAssistantOutputs,
  getAssistantApiHint,
  listProviderModels,
  searchPapers,
  testProviderConnections
} from './services/assistantApi';
import { getStoredRuntimeSettings, setStoredRuntimeSettings } from './services/runtimeConfig';
import { DEFAULT_PROVIDER_ROUTING } from '../shared/providers.js';

const PAGE_OPTIONS = [
  { id: 'search', label: '检索' },
  { id: 'reading', label: '帮读' },
  { id: 'insights', label: '对比整理' },
  { id: 'settings', label: '设置' }
];

const STAGE_TASK_LABELS = {
  beginner: '入门论文',
  reproduction: '快速复现',
  proposal: 'baseline',
  survey: '相关工作'
};

const MAX_COMPARE_COUNT = 3;
const MAX_THREAD_MESSAGES = 10;

function normalizeText(value) {
  return String(value).toLowerCase().replace(/[^\p{L}\p{N}\u4e00-\u9fa5]+/gu, '');
}

function collectQueryTokens(query) {
  const textTokens = query
    .toLowerCase()
    .split(/[^\p{L}\p{N}\u4e00-\u9fa5]+/gu)
    .filter((token) => token.length >= 2);

  const chineseChunks = query.match(/[\u4e00-\u9fa5]{2,}/g) ?? [];
  const chineseTokens = chineseChunks.flatMap((chunk) => {
    if (chunk.length <= 4) {
      return [chunk];
    }

    const pieces = [];
    for (let size = 4; size >= 2; size -= 1) {
      for (let index = 0; index <= chunk.length - size; index += 1) {
        pieces.push(chunk.slice(index, index + size));
      }
    }
    return pieces;
  });

  return Array.from(new Set([...textTokens, ...chineseTokens]));
}

function buildRelevance(score) {
  if (score >= 95) return '高度匹配';
  if (score >= 88) return '较高匹配';
  if (score >= 78) return '中等匹配';
  return '可补充阅读';
}

function getStageTask(paper, stage) {
  return paper.taskFit.find((item) => item.label === STAGE_TASK_LABELS[stage]) ?? paper.taskFit.find((item) => item.recommended) ?? paper.taskFit[0];
}

function buildStageVerdict(paper, stage) {
  const detail = paper.summary.stageAdvice[stage];
  const positiveStages = {
    beginner: paper.difficultyLevel <= 1,
    reproduction: paper.suitableFor.includes('baseline') || paper.openSource === '是',
    proposal: paper.suitableFor.includes('方法借鉴') || paper.suitableFor.includes('related work'),
    survey: paper.suitableFor.includes('related work')
  };

  return {
    label: positiveStages[stage] ? '适合当前阶段' : '建议后读',
    detail
  };
}

function buildEvidenceList(paper, query, stage) {
  const evidence = [];

  if (query.includes('baseline') && paper.suitableFor.includes('baseline')) evidence.push('它本身就是成熟 baseline 路线。');
  if ((query.includes('综述') || query.includes('related work')) && paper.suitableFor.includes('related work')) evidence.push('它适合补 related work 与路线图。');
  if ((query.includes('实时') || query.includes('部署')) && paper.route.id === 'real-time') evidence.push('它更偏工程部署和 demo 落地。');
  if (stage === 'beginner' && paper.difficultyLevel === 1) evidence.push('理解门槛低，适合先建立基本直觉。');
  if (stage === 'reproduction' && paper.openSource === '是') evidence.push('有开源实现，适合快速复现。');
  if (stage === 'proposal' && paper.suitableFor.includes('方法借鉴')) evidence.push('有清晰可借鉴的设计点，适合开题期拆思路。');
  if (stage === 'survey' && paper.suitableFor.includes('related work')) evidence.push('适合放进路线综述和横向比较。');

  const stageTask = getStageTask(paper, stage);
  if (stageTask) {
    evidence.push(stageTask.reason);
  }

  return Array.from(new Set(evidence)).slice(0, 3);
}

function buildReason(paper, query, stage) {
  return buildEvidenceList(paper, query, stage)[0] ?? paper.summary.noteFocus;
}

function rankPapers(papers, direction, needs, stage) {
  return papers
    .map((paper) => {
      const matchScore = scorePaper(paper, direction, needs, stage);
      const evidence = buildEvidenceList(paper, `${direction} ${needs}`.toLowerCase(), stage);

      return {
        ...paper,
        matchScore,
        evidence,
        relevance: buildRelevance(matchScore),
        stageVerdict: buildStageVerdict(paper, stage),
        recommendedReason: buildReason(paper, `${direction} ${needs}`.toLowerCase(), stage),
        recommendationLabel: buildRecommendationLabel(paper, stage),
        matchBreakdown: buildMatchBreakdown(paper, direction, needs, stage)
      };
    })
    .sort((left, right) => right.matchScore - left.matchScore || right.year - left.year);
}

function scorePaper(paper, direction, needs, stage) {
  const query = `${direction} ${needs}`;
  const tokens = collectQueryTokens(query);
  const haystack = normalizeText([
    paper.title,
    paper.tags.join(' '),
    paper.keywords.join(' '),
    paper.summary.oneLiner,
    paper.summary.abstractZh,
    paper.suitableFor.join(' '),
    paper.datasets.join(' '),
    paper.positioning.role,
    paper.positioning.fieldLine,
    paper.positioning.differentFromOthers
  ].join(' '));

  let score = paper.baseScore;

  tokens.forEach((token) => {
    const normalizedToken = normalizeText(token);
    if (!normalizedToken) return;
    if (haystack.includes(normalizedToken)) score += normalizedToken.length >= 4 ? 8 : 4;

    paper.keywords.forEach((keyword) => {
      const normalizedKeyword = normalizeText(keyword);
      if (normalizedKeyword && (normalizedKeyword.includes(normalizedToken) || normalizedToken.includes(normalizedKeyword))) {
        score += 5;
      }
    });
  });

  if (query.toLowerCase().includes('baseline') && paper.suitableFor.includes('baseline')) score += 12;
  if ((query.includes('开源') || query.includes('复现')) && paper.openSource === '是') score += 8;
  if ((query.includes('综述') || query.includes('related work')) && paper.suitableFor.includes('related work')) score += 10;
  if ((query.includes('数据集') || query.includes('benchmark')) && paper.suitableFor.includes('数据集参考')) score += 8;
  if ((query.includes('部署') || query.includes('demo')) && paper.route.id === 'real-time') score += 8;
  if ((query.includes('transformer') || query.includes('大模型')) && paper.route.id === 'transformer') score += 8;
  if (stage === 'beginner' && paper.difficultyLevel === 1) score += 10;
  if (stage === 'reproduction' && paper.suitableFor.includes('baseline')) score += 8;
  if (stage === 'proposal' && paper.suitableFor.includes('方法借鉴')) score += 8;
  if (stage === 'survey' && paper.suitableFor.includes('related work')) score += 8;

  return Math.min(score, 99);
}

function buildMatchBreakdown(paper, direction, needs, stage) {
  const query = `${direction} ${needs}`;
  const tokens = collectQueryTokens(query);
  const haystack = normalizeText([
    paper.title,
    paper.tags.join(' '),
    paper.keywords.join(' '),
    paper.summary.oneLiner,
    paper.summary.abstractZh,
    paper.positioning.fieldLine,
    paper.positioning.differentFromOthers
  ].join(' '));

  const matchedTokens = tokens.filter((token) => haystack.includes(normalizeText(token)));
  const stageTask = getStageTask(paper, stage);

  const directionMatch = matchedTokens.length >= 4 ? '高' : matchedTokens.length >= 2 ? '中' : '低';
  const stageMatch = stageTask?.recommended ? '高' : paper.difficultyLevel <= 2 ? '中' : '低';
  const reproductionFriendliness = paper.openSource === '是' && paper.suitableFor.includes('baseline')
    ? '高'
    : paper.openSource === '是'
      ? '中'
      : '低';
  const readingBarrier = paper.difficultyLevel === 1 ? '低' : paper.difficultyLevel === 2 ? '中' : '高';

  return [
    {
      label: '方向匹配',
      value: directionMatch,
      detail: matchedTokens.length ? `命中关键词：${matchedTokens.slice(0, 3).join(' / ')}` : '当前关键词与这篇论文重合较少。'
    },
    {
      label: '阶段匹配',
      value: stageMatch,
      detail: stageTask?.reason || paper.summary.stageAdvice[stage]
    },
    {
      label: '复现友好度',
      value: reproductionFriendliness,
      detail: paper.openSource === '是' ? '有开源实现，可以更快开始复现或验证。' : '没有明确开源实现，复现起步会更慢。'
    },
    {
      label: '阅读门槛',
      value: readingBarrier,
      detail: paper.difficultyLevel === 1 ? '结构清晰，适合先建立主线。' : paper.difficultyLevel === 2 ? '需要一定背景，但仍适合快速进入。' : '更适合已经掌握主线后再读。'
    }
  ];
}

function buildRecommendationLabel(paper, stage) {
  const stageTask = getStageTask(paper, stage);

  if (stageTask?.recommended && paper.difficultyLevel === 1) return '很适合当前阶段';
  if (stageTask?.recommended) return '适合作为第二篇';
  if (paper.suitableFor.includes('related work') || paper.suitableFor.includes('方法借鉴')) return '适合作为扩展阅读';
  return '不建议作为第一篇';
}

function buildLocalReadingOrder(allPapers, stage) {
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
      title: getPaperDisplayTitle(paper),
      reason: paper.summary.stageAdvice[stage]
    }));
}

function buildRouteRecommendations(papers, stage) {
  const routeMap = new Map();

  papers.forEach((paper) => {
    if (!routeMap.has(paper.route.id)) {
      routeMap.set(paper.route.id, {
        ...paper.route,
        papers: [],
        topScore: paper.matchScore
      });
    }

    const route = routeMap.get(paper.route.id);
    route.papers.push(paper);
    route.topScore = Math.max(route.topScore, paper.matchScore);
  });

  return [...routeMap.values()]
    .sort((left, right) => right.topScore - left.topScore)
    .slice(0, 3)
    .map((route) => {
      const firstPaper = route.papers[0];
      return {
        id: route.id,
        title: route.label,
        description: route.description,
        firstPaperTitle: getPaperDisplayTitle(firstPaper),
        reason: firstPaper.summary.stageAdvice[stage],
        difference: firstPaper.positioning.differentFromOthers
      };
    });
}

function buildComparisonRows(papers, readingOrder, stage) {
  return papers.map((paper, index) => {
    const reading = readingOrder.find((item) => item.id === paper.id);
    const stageFit = getStageTask(paper, stage);

    return {
      id: paper.id,
      title: getPaperDisplayTitle(paper),
      route: paper.route.label,
      coreIdea: paper.understanding.coreIdea,
      advantage: paper.understanding.biggestAdvantage,
      tradeoff: paper.understanding.tradeoff,
      stageFit: `${stageFit?.label || '当前阶段'}：${stageFit?.recommended ? '更适合' : '建议后读'}`,
      stageReason: stageFit?.reason || paper.summary.stageAdvice[stage],
      usage: paper.suitableFor.join(' / '),
      readingOrder: reading?.order || index + 1,
      readingReason: reading?.reason || paper.summary.stageAdvice[stage]
    };
  });
}

function buildActionSuggestions(papers, readingOrder, stage) {
  const firstRead = readingOrder[0];
  const baselinePaper = papers.find((paper) => paper.suitableFor.includes('baseline') && paper.openSource === '是') ?? papers[0];
  const methodPaper = papers.find((paper) => paper.suitableFor.includes('方法借鉴')) ?? papers[0];
  const canSkipPaper = [...papers].sort((left, right) => right.difficultyLevel - left.difficultyLevel)[0] ?? papers[0];
  const stageLabel = stageOptions.find((item) => item.id === stage)?.label || stage;

  return [
    {
      title: '先读哪篇',
      detail: firstRead ? `先读《${firstRead.title}》。原因是：${firstRead.reason}` : '当前没有可排序论文，建议先重新筛选。'
    },
    {
      title: '先复现哪篇',
      detail: baselinePaper ? `优先从《${getPaperDisplayTitle(baselinePaper)}》开始，它更适合 ${stageLabel} 的快速起步。` : '当前没有明显适合作为 baseline 的论文。'
    },
    {
      title: '先借鉴哪篇',
      detail: methodPaper ? `如果你在找可迁移设计点，优先看《${getPaperDisplayTitle(methodPaper)}》的设计动机和方法图。` : '当前没有明显偏方法借鉴的论文。'
    },
    {
      title: '可以先略过谁',
      detail: canSkipPaper ? `《${getPaperDisplayTitle(canSkipPaper)}》阅读门槛更高，建议在主线建立后再回来看。` : '当前没有明显需要后置的论文。'
    }
  ];
}

function buildTerminology(papers) {
  const glossary = papers.flatMap((paper) => paper.readingGuide?.glossary || []);
  const unique = [];
  const seen = new Set();

  glossary.forEach((item) => {
    if (seen.has(item.term)) return;
    seen.add(item.term);
    unique.push(item);
  });

  return unique.slice(0, 6);
}

function buildNotice(mode, error, successTitle) {
  if (error) {
    return {
      tone: 'warning',
      title: '当前接口结果未成功生成',
      description: '下面展示的是基于 mock 数据和本地结构化规则整理出的示例内容，不建议把这些判断当成最终结论。'
    };
  }

  if (mode === 'mock') {
    return {
      tone: 'info',
      title: '当前为示例模式',
      description: '下面内容用于演示“如何理解论文”和“如何比较论文”，不代表真实接口最终输出。'
    };
  }

  return {
    tone: 'success',
    title: successTitle,
    description: '当前页面在接口结果基础上补充了结构化解释，重点帮助你理解问题、方法、实验和适用场景。'
  };
}

function buildDefaultOutputs() {
  return {
    paperReading: null,
    comparison: {
      highlights: ['点击生成后，这里会展示多篇论文差异分析。'],
      providerComment: '当前是默认占位内容。'
    },
    readingOrder: [],
    notes: [],
    tableRows: [],
    meta: {
      mode: 'mock',
      providerRouting: DEFAULT_PROVIDER_ROUTING
    }
  };
}

function buildDefaultReadingProgress() {
  return {
    problem: false,
    method: false,
    experiment: false,
    source: false
  };
}

function buildAskThreadKey(activePage, selectedPaper) {
  if (!selectedPaper) {
    return '';
  }

  return `${activePage}:${selectedPaper.id}`;
}

function trimThread(messages) {
  return messages.slice(-MAX_THREAD_MESSAGES);
}

function buildFallbackAssistantReply(message) {
  return {
    role: 'assistant',
    content: `当前追问没有成功生成，原因是：${message}`,
    whyItMatters: '建议先确认接口配置是否可用；如果你只是想继续浏览，也可以先看当前页面的结构化结果。',
    sourcePointer: '建议回原文先看摘要、方法图和主结果表，至少先建立主线。',
    relatedTerms: []
  };
}

function buildQuickQuestions(selectedPaper, activePage, currentMessages) {
  const latestAssistant = [...currentMessages].reverse().find((item) => item.role === 'assistant' && item.suggestedNextQuestions?.length);
  if (latestAssistant?.suggestedNextQuestions?.length) {
    return latestAssistant.suggestedNextQuestions.slice(0, 3);
  }

  if (activePage === 'insights') {
    return [
      '这几篇论文真正差在路线、目标还是工程代价？',
      '如果我只复现一篇，先复现哪篇最稳？',
      '哪篇更适合写 related work，哪篇更适合做 baseline？'
    ];
  }

  return selectedPaper?.readingGuide?.followUpQuestions?.slice(0, 3) ?? [];
}

function getInitialPage() {
  if (typeof window === 'undefined') {
    return 'search';
  }

  const page = window.location.hash.replace('#', '');
  return PAGE_OPTIONS.some((item) => item.id === page) ? page : 'search';
}

function App() {
  const [paperPool, setPaperPool] = useState(mockPapers);
  const [direction, setDirection] = useState('人体姿态估计');
  const [needs, setNeeds] = useState('想找适合做 baseline、方便复现、能快速建立论文地图的方法。');
  const [stage, setStage] = useState('reproduction');
  const [runtimeMode, setRuntimeMode] = useState('api');
  const [runtimeSettings, setRuntimeSettings] = useState(getStoredRuntimeSettings());
  const [selectedId, setSelectedId] = useState(mockPapers[0]?.id ?? '');
  const [compareIds, setCompareIds] = useState(['simple-baselines', 'hrnet', 'rtmpose']);
  const [lastAutoPick, setLastAutoPick] = useState(mockPapers[0]?.title ?? '');
  const [lastSearchContext, setLastSearchContext] = useState({
    direction: '人体姿态估计',
    needs: '想找适合做 baseline、方便复现、能快速建立论文地图的方法。',
    stage: 'reproduction',
    runtimeMode: 'api'
  });
  const [activePage, setActivePage] = useState(getInitialPage());
  const [outputs, setOutputs] = useState(buildDefaultOutputs());
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [loading, setLoading] = useState({ detail: false, insights: false });
  const [errors, setErrors] = useState({ detail: '', insights: '' });
  const [isTestingConnections, setIsTestingConnections] = useState(false);
  const [connectionResult, setConnectionResult] = useState(null);
  const [connectionError, setConnectionError] = useState('');
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [availableModels, setAvailableModels] = useState([]);
  const [modelListError, setModelListError] = useState('');
  const [readingProgress, setReadingProgress] = useState({});
  const [isAskOpen, setIsAskOpen] = useState(false);
  const [askInput, setAskInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [questionThreads, setQuestionThreads] = useState({});

  const rankedPapers = useMemo(() => rankPapers(paperPool, direction, needs, stage), [paperPool, direction, needs, stage]);

  const selectedPaper = rankedPapers.find((paper) => paper.id === selectedId) ?? rankedPapers[0] ?? null;
  const comparisonPapers = compareIds.map((id) => rankedPapers.find((paper) => paper.id === id)).filter(Boolean).slice(0, MAX_COMPARE_COUNT);
  const selectedComparisonPapers = comparisonPapers.length ? comparisonPapers : rankedPapers.slice(0, MAX_COMPARE_COUNT);
  const previewPapers = rankedPapers.slice(0, 4);
  const localReadingOrder = useMemo(() => buildLocalReadingOrder(rankedPapers, stage), [rankedPapers, stage]);
  const displayReadingOrder = outputs.readingOrder.length ? outputs.readingOrder : localReadingOrder;
  const routeRecommendations = useMemo(() => buildRouteRecommendations(rankedPapers, stage), [rankedPapers, stage]);
  const comparisonRows = useMemo(
    () => buildComparisonRows(selectedComparisonPapers, displayReadingOrder, stage),
    [selectedComparisonPapers, displayReadingOrder, stage]
  );
  const terminology = useMemo(
    () => buildTerminology(selectedComparisonPapers.length ? selectedComparisonPapers : rankedPapers.slice(0, MAX_COMPARE_COUNT)),
    [selectedComparisonPapers, rankedPapers]
  );
  const actionSuggestions = useMemo(
    () => buildActionSuggestions(selectedComparisonPapers, displayReadingOrder, stage),
    [selectedComparisonPapers, displayReadingOrder, stage]
  );
  const detailNotice = buildNotice(runtimeMode, errors.detail, '当前为结构化帮读结果');
  const insightsNotice = buildNotice(runtimeMode, errors.insights, '当前为结构化对比结果');
  const askThreadKey = buildAskThreadKey(activePage, selectedPaper);
  const currentMessages = askThreadKey ? (questionThreads[askThreadKey] ?? []) : [];
  const currentProgress = selectedPaper ? (readingProgress[selectedPaper.id] ?? buildDefaultReadingProgress()) : buildDefaultReadingProgress();
  const quickQuestions = buildQuickQuestions(selectedPaper, activePage, currentMessages);
  const showAskDrawer = Boolean(selectedPaper && (activePage === 'reading' || activePage === 'insights'));
  const hasPendingSearchChanges = direction !== lastSearchContext.direction
    || needs !== lastSearchContext.needs
    || stage !== lastSearchContext.stage
    || runtimeMode !== lastSearchContext.runtimeMode;

  async function runGeneration(nextSelectedId = selectedId, nextCompareIds = compareIds, sourcePapers = rankedPapers) {
    const nextSelectedPaper = sourcePapers.find((paper) => paper.id === nextSelectedId) ?? sourcePapers[0] ?? null;
    const nextComparisonPapers = nextCompareIds.map((id) => sourcePapers.find((paper) => paper.id === id)).filter(Boolean).slice(0, MAX_COMPARE_COUNT);
    if (!nextSelectedPaper) return;

    setLoading({ detail: true, insights: true });
    setErrors({ detail: '', insights: '' });

    try {
      const result = await generateAssistantOutputs({
        mode: runtimeMode,
        selectedPaper: nextSelectedPaper,
        comparePapers: nextComparisonPapers.length ? nextComparisonPapers : sourcePapers.slice(0, MAX_COMPARE_COUNT),
        allPapers: sourcePapers,
        direction,
        needs,
        stage,
        runtimeSettings
      });
      setOutputs(result);
    } catch {
      const message = runtimeMode === 'api'
        ? '调用 API 失败，请检查设置页中的接口地址、Key 和 Model。'
        : '生成失败，请稍后重试。';
      setOutputs(buildDefaultOutputs());
      setErrors({ detail: message, insights: message });
    } finally {
      setLoading({ detail: false, insights: false });
    }
  }

  async function handleTestConnections() {
    setIsTestingConnections(true);
    setConnectionError('');

    try {
      const result = await testProviderConnections(runtimeSettings);
      const nextResult = result.results?.[0] ?? null;
      setConnectionResult(nextResult);

      if (nextResult && nextResult.ok === false) {
        setConnectionError(nextResult.message || '连接测试失败。');
      }
    } catch (error) {
      setConnectionError(error?.message || '连接测试失败，请确认设置页中的接口配置。');
    } finally {
      setIsTestingConnections(false);
    }
  }

  async function handleLoadModels() {
    setIsLoadingModels(true);
    setModelListError('');

    try {
      const result = await listProviderModels(runtimeSettings);
      const nextResult = result.results?.[0] ?? null;
      const models = nextResult?.models || [];
      setAvailableModels(models);

      if (nextResult && nextResult.ok === false) {
        setModelListError(nextResult.message || '获取模型列表失败。');
      }

      if (models.length && !runtimeSettings.universalModel) {
        const nextSettings = { ...runtimeSettings, universalModel: models[0] };
        setRuntimeSettings(nextSettings);
        setStoredRuntimeSettings(nextSettings);
      }
    } catch (error) {
      setModelListError(error?.message || '获取模型列表失败，请确认设置页中的接口配置。');
    } finally {
      setIsLoadingModels(false);
    }
  }

  function handleRuntimeSettingChange(key, value) {
    setRuntimeSettings((current) => {
      const nextSettings = { ...current, [key]: value };
      setStoredRuntimeSettings(nextSettings);
      return nextSettings;
    });
  }

  function openPage(page) {
    setActivePage(page);
  }

  function handleToggleProgress(step) {
    if (!selectedPaper) return;

    setReadingProgress((current) => ({
      ...current,
      [selectedPaper.id]: {
        ...(current[selectedPaper.id] ?? buildDefaultReadingProgress()),
        [step]: !(current[selectedPaper.id] ?? buildDefaultReadingProgress())[step]
      }
    }));
  }

  async function submitQuestion(question) {
    if (!selectedPaper) {
      return;
    }

    const trimmed = question.trim();
    if (!trimmed) {
      return;
    }

    const key = buildAskThreadKey(activePage, selectedPaper);
    const userMessage = { role: 'user', content: trimmed };
    const history = trimThread([...(questionThreads[key] ?? []), userMessage]);

    setQuestionThreads((current) => ({
      ...current,
      [key]: history
    }));
    setAskInput('');
    setIsAskOpen(true);
    setIsAsking(true);

    try {
      const result = await askPaperQuestion({
        mode: runtimeMode,
        selectedPaper,
        comparePapers: selectedComparisonPapers,
        direction,
        needs,
        stage,
        question: trimmed,
        pageContext: activePage,
        history,
        runtimeSettings
      });

      const assistantMessage = {
        role: 'assistant',
        content: result.answer,
        whyItMatters: result.whyItMatters,
        sourcePointer: result.sourcePointer,
        relatedTerms: result.relatedTerms ?? [],
        suggestedNextQuestions: result.suggestedNextQuestions ?? []
      };

      setQuestionThreads((current) => ({
        ...current,
        [key]: trimThread([...(current[key] ?? history), assistantMessage])
      }));
    } catch (error) {
      setQuestionThreads((current) => ({
        ...current,
        [key]: trimThread([...(current[key] ?? history), buildFallbackAssistantReply(error?.message || '追问失败')])
      }));
    } finally {
      setIsAsking(false);
    }
  }

  function handleSubmitAsk() {
    void submitQuestion(askInput);
  }

  function handleQuickAsk(question) {
    setAskInput('');
    void submitQuestion(question);
  }

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    const handleHashChange = () => {
      const page = window.location.hash.replace('#', '');
      if (PAGE_OPTIONS.some((item) => item.id === page)) {
        setActivePage(page);
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const nextUrl = `${window.location.pathname}${window.location.search}#${activePage}`;
    window.history.replaceState(null, '', nextUrl);
  }, [activePage]);

  useEffect(() => {
    const hasApiConfig = Boolean(
      runtimeSettings.universalApiKey && runtimeSettings.universalBaseUrl && runtimeSettings.universalModel
    );

    if (runtimeMode === 'api' && !hasApiConfig) {
      return;
    }

    void runGeneration(selectedId, compareIds);
  }, [runtimeMode, stage, runtimeSettings.universalApiKey, runtimeSettings.universalBaseUrl, runtimeSettings.universalModel]);

  useEffect(() => {
    if (runtimeMode === 'mock') {
      setPaperPool(mockPapers);
    }
  }, [runtimeMode]);

  useEffect(() => {
    if (activePage !== 'reading' && activePage !== 'insights') {
      setIsAskOpen(false);
    }
  }, [activePage]);

  async function handleSearch() {
    setSearchError('');

    if (runtimeMode !== 'api') {
      setPaperPool(mockPapers);
      setSearchError('当前是 Mock 模式，只会重排演示论文，不会检索出新的真实论文。切到 API 模式后才会出现新论文。');
      const nextRankedPapers = rankPapers(mockPapers, direction, needs, stage);
      if (!nextRankedPapers.length) return;
      const nextSelectedId = nextRankedPapers[0].id;
      const nextCompareIds = nextRankedPapers.slice(0, MAX_COMPARE_COUNT).map((paper) => paper.id);
      setSelectedId(nextSelectedId);
      setCompareIds(nextCompareIds);
      setLastAutoPick(getPaperDisplayTitle(nextRankedPapers[0]));
      setLastSearchContext({ direction, needs, stage, runtimeMode });
      setActivePage('reading');
      await runGeneration(nextSelectedId, nextCompareIds, nextRankedPapers);
      return;
    }

    setIsSearching(true);

    try {
      const result = await searchPapers({
        mode: runtimeMode,
        direction,
        needs,
        runtimeSettings,
        limit: 8
      });
      const nextPaperPool = result.papers?.length ? result.papers : [];
      if (!nextPaperPool.length) {
        setPaperPool([]);
        setSelectedId('');
        setCompareIds([]);
        setLastAutoPick('');
        setOutputs(buildDefaultOutputs());
        setErrors({ detail: '', insights: '' });
        setActivePage('search');
        setSearchError('这次真实检索没有返回新论文。请换一个更具体的方向，或者直接输入英文关键词再试。');
        return;
      }
      const nextRankedPapers = rankPapers(nextPaperPool, direction, needs, stage);
      const nextSelectedId = nextRankedPapers[0]?.id ?? '';
      const nextCompareIds = nextRankedPapers.slice(0, MAX_COMPARE_COUNT).map((paper) => paper.id);

      setPaperPool(nextPaperPool);
      setSelectedId(nextSelectedId);
      setCompareIds(nextCompareIds);
      setLastAutoPick(nextRankedPapers[0] ? getPaperDisplayTitle(nextRankedPapers[0]) : '');
      setLastSearchContext({ direction, needs, stage, runtimeMode });
      setActivePage('reading');

      await runGeneration(nextSelectedId, nextCompareIds, nextRankedPapers);
    } catch (error) {
      setPaperPool([]);
      setSelectedId('');
      setCompareIds([]);
      setLastAutoPick('');
      setOutputs(buildDefaultOutputs());
      setErrors({ detail: '', insights: '' });
      setActivePage('search');
      setSearchError(error?.message || '真实检索失败，当前没有展示旧论文。请检查接口或稍后重试。');
    } finally {
      setIsSearching(false);
    }
  }

  function handleSelectPaper(id) {
    setSelectedId(id);
    setActivePage('reading');
    void runGeneration(id, compareIds);
  }

  function handlePickPreview(id) {
    setSelectedId(id);
    setActivePage('reading');
    void runGeneration(id, compareIds);
  }

  function handleToggleCompare(id) {
    const nextCompareIds = compareIds.includes(id) ? compareIds.filter((item) => item !== id) : [...compareIds, id].slice(-MAX_COMPARE_COUNT);
    setCompareIds(nextCompareIds);
    void runGeneration(selectedId, nextCompareIds);
  }

  return (
    <div className="app-shell">
      <div className="app-shell__backdrop" />
      <main className="app">
        <header className="app-header surface">
          <div className="app-brand">
            <span className="eyebrow">Paper Reading Assistant</span>
            <div>
              <h1>论文帮读助手</h1>
              <p>从“摘要堆叠”改成“理解驱动”：先帮助你选对论文，再逐步理解问题、方法、实验与价值。</p>
            </div>
          </div>

          <nav className="page-nav" aria-label="页面导航">
            {PAGE_OPTIONS.map((page) => (
              <button
                key={page.id}
                type="button"
                className={activePage === page.id ? 'page-nav__button page-nav__button--active' : 'page-nav__button'}
                onClick={() => openPage(page.id)}
              >
                {page.label}
              </button>
            ))}
          </nav>

          <div className="app-toolbar">
            <span className="badge">统一 API 模式</span>
            <span className="badge badge--soft">{selectedPaper ? `当前论文：${getPaperDisplayTitle(selectedPaper)}` : '未选择论文'}</span>
            <span className="badge badge--soft">{`当前阶段：${stageOptions.find((item) => item.id === stage)?.label || stage}`}</span>
          </div>
        </header>

        {activePage === 'search' ? (
          <SearchPanel
            direction={direction}
            needs={needs}
            stage={stage}
            stages={stageOptions}
            apiHint={getAssistantApiHint(runtimeMode, runtimeSettings.apiBase)}
            resultCount={rankedPapers.length}
            compareCount={compareIds.length}
            autoPickedTitle={lastAutoPick}
            previewPapers={previewPapers}
            routeRecommendations={routeRecommendations}
            readingOrder={displayReadingOrder}
            isGenerating={isSearching || loading.detail || loading.insights}
            searchError={searchError}
            hasPendingSearchChanges={hasPendingSearchChanges}
            onDirectionChange={setDirection}
            onNeedsChange={setNeeds}
            onStageChange={setStage}
            onSearch={() => void handleSearch()}
            onOpenReading={() => openPage('reading')}
            onOpenInsights={() => openPage('insights')}
            onOpenSettings={() => openPage('settings')}
            onPickPaper={handlePickPreview}
          />
        ) : null}

        {activePage === 'reading' ? (
          <section className="page-shell">
            <div className="page-shell__header">
              <div>
                <span className="eyebrow">Reading</span>
                <h2>单篇帮读页</h2>
                <p>先用三句话建立主线，再看论文定位、设计动机、实验在回答什么，以及它对你有没有用。</p>
              </div>
              <div className="page-shell__meta">
                <span>{`当前对比池 ${compareIds.length} 篇`}</span>
                <button type="button" className="secondary-button" onClick={() => openPage('insights')}>
                  去对比整理页
                </button>
              </div>
            </div>

            <section className="workspace">
              <PaperList
                papers={rankedPapers}
                selectedId={selectedPaper?.id}
                compareIds={compareIds}
                onSelect={handleSelectPaper}
                onToggleCompare={handleToggleCompare}
              />

              <div className="workspace__main">
                <DetailPanel
                  paper={selectedPaper}
                  analysis={outputs.paperReading}
                  loading={loading.detail}
                  error={errors.detail}
                  runtimeMode={runtimeMode}
                  notice={detailNotice}
                  progress={currentProgress}
                  askInput={askInput}
                  isAsking={isAsking}
                  onAskInputChange={setAskInput}
                  onAskSubmit={handleSubmitAsk}
                  onToggleProgress={handleToggleProgress}
                  onAskQuestion={handleQuickAsk}
                  onRefresh={() => void runGeneration(selectedId, compareIds)}
                />
              </div>
            </section>
          </section>
        ) : null}

        {activePage === 'insights' ? (
          <section className="page-shell">
            <div className="page-shell__header">
              <div>
                <span className="eyebrow">Insights</span>
                <h2>对比与整理页</h2>
                <p>先按技术路线分组，再看核心差异、决策表、阅读顺序和自动笔记。</p>
              </div>
              <div className="page-shell__meta">
                <span>{`已加入对比 ${selectedComparisonPapers.length} 篇`}</span>
                <button type="button" className="secondary-button" onClick={() => openPage('reading')}>
                  回帮读页
                </button>
              </div>
            </div>

            <section className="workspace workspace--wide">
              <PaperList
                papers={rankedPapers}
                selectedId={selectedPaper?.id}
                compareIds={compareIds}
                onSelect={handleSelectPaper}
                onToggleCompare={handleToggleCompare}
              />

              <div className="workspace__main">
                <InsightPanels
                  comparisonPapers={selectedComparisonPapers}
                  comparison={outputs.comparison}
                  readingOrder={displayReadingOrder}
                  notes={outputs.notes}
                  tableRows={outputs.tableRows}
                  comparisonRows={comparisonRows}
                  terminology={terminology}
                  actionSuggestions={actionSuggestions}
                  loading={loading.insights}
                  error={errors.insights}
                  runtimeMode={runtimeMode}
                  notice={insightsNotice}
                  askInput={askInput}
                  isAsking={isAsking}
                  onAskInputChange={setAskInput}
                  onAskSubmit={handleSubmitAsk}
                  onAskQuestion={handleQuickAsk}
                  onRefresh={() => void runGeneration(selectedId, compareIds)}
                />
              </div>
            </section>
          </section>
        ) : null}

        {activePage === 'settings' ? (
          <SettingsPanel
            apiHint={getAssistantApiHint(runtimeMode, runtimeSettings.apiBase)}
            runtimeSettings={runtimeSettings}
            availableModels={availableModels}
            isTestingConnections={isTestingConnections}
            isLoadingModels={isLoadingModels}
            connectionResult={connectionResult}
            connectionError={connectionError}
            modelListError={modelListError}
            onRuntimeSettingChange={handleRuntimeSettingChange}
            onTestConnections={handleTestConnections}
            onLoadModels={handleLoadModels}
          />
        ) : null}

        {showAskDrawer ? (
          <AskDrawer
            open={isAskOpen}
            title={activePage === 'insights' ? '围绕当前对比组继续追问' : '围绕当前论文继续追问'}
            placeholder="对这篇论文哪里没看懂？可以直接问方法、实验、术语、复现问题。"
            messages={currentMessages}
            inputValue={askInput}
            quickQuestions={quickQuestions}
            onOpen={() => setIsAskOpen(true)}
            onClose={() => setIsAskOpen(false)}
            onInputChange={setAskInput}
            onQuickQuestion={handleQuickAsk}
            onSubmit={handleSubmitAsk}
            isSending={isAsking}
          />
        ) : null}
      </main>
    </div>
  );
}

export default App;
