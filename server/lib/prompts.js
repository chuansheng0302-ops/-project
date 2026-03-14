function stringifyPaper(paper) {
  return JSON.stringify(
    {
      id: paper.id,
      title: paper.title,
      venue: paper.venue,
      year: paper.year,
      tags: paper.tags,
      datasets: paper.datasets,
      suitableFor: paper.suitableFor,
      summary: paper.summary
    },
    null,
    2
  );
}

export function buildSummaryPrompt({ selectedPaper, direction, needs, stage, provider }) {
  return [
    'Write all user-facing text in Simplified Chinese.',
    'Return JSON only.',
    `Provider role: ${provider}.`,
    `User direction: ${direction}.`,
    `User needs: ${needs}.`,
    `Current stage: ${stage}.`,
    'Analyze the selected paper and fill these fields:',
    'oneLiner, abstractZh, innovations[], methodSteps[], experiments[], stageDecision{label,detail}, fitTags[], providerComment.',
    'Selected paper JSON:',
    stringifyPaper(selectedPaper)
  ].join('\n\n');
}

export function buildComparisonPrompt({ comparePapers, direction, needs, stage, provider }) {
  return [
    'Write all user-facing text in Simplified Chinese.',
    'Return JSON only.',
    `Provider role: ${provider}.`,
    `User direction: ${direction}.`,
    `User needs: ${needs}.`,
    `Current stage: ${stage}.`,
    'Compare these papers. Generate highlights[] and providerComment.',
    'Focus on baseline value, method borrowing value, recency, and reading priority.',
    'Compare papers JSON:',
    JSON.stringify(comparePapers.map((paper) => ({
      id: paper.id,
      title: paper.title,
      year: paper.year,
      suitableFor: paper.suitableFor,
      summary: paper.summary,
      datasets: paper.datasets,
      openSource: paper.openSource
    })), null, 2)
  ].join('\n\n');
}

export function buildOrganizationPrompt({ comparePapers, allPapers, direction, needs, stage, provider }) {
  return [
    'Write all user-facing text in Simplified Chinese.',
    'Return JSON only.',
    `Provider role: ${provider}.`,
    `User direction: ${direction}.`,
    `User needs: ${needs}.`,
    `Current stage: ${stage}.`,
    'Generate readingOrder[], notes[], and tableRows[].',
    'readingOrder should be a practical sequence for the current stage.',
    'tableRows must include year, method, datasets, openSource, pros, cons.',
    'Selected compare papers JSON:',
    JSON.stringify(comparePapers.map((paper) => ({
      id: paper.id,
      title: paper.title,
      year: paper.year,
      suitableFor: paper.suitableFor,
      summary: paper.summary,
      datasets: paper.datasets,
      openSource: paper.openSource
    })), null, 2),
    'All ranked papers JSON:',
    JSON.stringify(allPapers.map((paper) => ({
      id: paper.id,
      title: paper.title,
      year: paper.year,
      suitableFor: paper.suitableFor,
      difficultyLevel: paper.difficultyLevel,
      stageVerdict: paper.stageVerdict
    })), null, 2)
  ].join('\n\n');
}

export function buildAskPrompt({
  selectedPaper,
  comparePapers = [],
  direction,
  needs,
  stage,
  provider,
  question,
  pageContext,
  history = []
}) {
  return [
    'Write all user-facing text in Simplified Chinese.',
    `Provider role: ${provider}.`,
    `Current page context: ${pageContext}.`,
    `User direction: ${direction}.`,
    `User needs: ${needs}.`,
    `Current stage: ${stage}.`,
    'You are a paper follow-up tutor, not a generic chatbot.',
    'Answer the user question with plain language first.',
    'Then explain why the answer matters for understanding, comparison, or reproduction.',
    'Finally point the user back to the original paper section, figure, or table they should inspect.',
    'If the question is about comparison, use the current compare papers.',
    'If the question is about reproduction, prioritize implementation bottlenecks, dependency assumptions, and what to inspect in code or experiments.',
    'Return exactly in the template below. Do not output any extra commentary before or after it.',
    '[ANSWER]',
    '用白话直接回答用户问题。',
    '[/ANSWER]',
    '[WHY]',
    '解释为什么这件事重要。',
    '[/WHY]',
    '[SOURCE]',
    '建议回原文看哪里。',
    '[/SOURCE]',
    '[NEXT]',
    '- 后续问题 1',
    '- 后续问题 2',
    '- 后续问题 3',
    '[/NEXT]',
    '[TERMS]',
    '- 术语1: 术语解释',
    '- 术语2: 术语解释',
    '[/TERMS]',
    'Current selected paper JSON:',
    stringifyPaper(selectedPaper),
    'Current compare papers JSON:',
    JSON.stringify(comparePapers.map((paper) => ({
      id: paper.id,
      title: paper.title,
      year: paper.year,
      route: paper.route,
      positioning: paper.positioning,
      summary: paper.summary,
      readingGuide: paper.readingGuide
    })), null, 2),
    'Recent conversation history JSON:',
    JSON.stringify(history, null, 2),
    `User question: ${question}`
  ].join('\n\n');
}

export function buildSearchLocalizationPrompt({ papers, direction, needs }) {
  return [
    'Write all user-facing text in Simplified Chinese.',
    'Return JSON only.',
    `User direction: ${direction}.`,
    `User needs: ${needs}.`,
    'You are localizing paper search results for a Chinese academic product.',
    'Do not fabricate technical claims beyond the provided title, abstract, route, and summary.',
    'Prefer concise Chinese that is easy to scan in cards and comparison tables.',
    'titleZh should be a natural Chinese title, not a literal word-by-word translation.',
    'oneLinerZh should be one sentence.',
    'differenceZh should focus on what makes this paper different from other papers in the same direction.',
    'coreIdeaZh should summarize the core idea in one short paragraph.',
    'problemZh, methodZh, evidenceZh should be plain Chinese explanations.',
    'Papers JSON:',
    JSON.stringify(papers.map((paper) => ({
      id: paper.id,
      title: paper.title,
      venue: paper.venue,
      year: paper.year,
      route: paper.route,
      positioning: paper.positioning,
      understanding: paper.understanding,
      summary: paper.summary
    })), null, 2)
  ].join('\n\n');
}
