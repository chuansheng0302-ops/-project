import { parseJsonResponse } from './json.js';

function extractSection(text, name) {
  const pattern = new RegExp(`\\[${name}\\]([\\s\\S]*?)\\[\\/${name}\\]`, 'i');
  const match = text.match(pattern);
  return match ? match[1].trim() : '';
}

function toBulletList(text) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^[-*]\s*/, '').trim())
    .filter(Boolean);
}

function parseRelatedTerms(text) {
  return toBulletList(text)
    .map((line) => {
      const separatorIndex = line.indexOf(':');
      if (separatorIndex === -1) {
        return null;
      }

      const term = line.slice(0, separatorIndex).trim();
      const explanation = line.slice(separatorIndex + 1).trim();

      if (!term || !explanation) {
        return null;
      }

      return { term, explanation };
    })
    .filter(Boolean);
}

function normalizeRelatedTerms(terms) {
  if (!Array.isArray(terms)) {
    return [];
  }

  return terms
    .map((item) => {
      if (item && typeof item === 'object') {
        const term = String(item.term || '').trim();
        const explanation = String(item.explanation || item.detail || '').trim();
        return term && explanation ? { term, explanation } : null;
      }

      if (typeof item === 'string') {
        const separatorIndex = item.indexOf(':');
        if (separatorIndex === -1) {
          return null;
        }

        const term = item.slice(0, separatorIndex).trim();
        const explanation = item.slice(separatorIndex + 1).trim();
        return term && explanation ? { term, explanation } : null;
      }

      return null;
    })
    .filter(Boolean);
}

function normalizeAskJson(data) {
  if (!data || typeof data !== 'object') {
    return null;
  }

  const answer = String(data.answer || '').trim();
  const whyItMatters = String(data.whyItMatters || data.why || '').trim();
  const sourcePointer = String(data.sourcePointer || data.source || '').trim();
  const suggestedNextQuestions = Array.isArray(data.suggestedNextQuestions)
    ? data.suggestedNextQuestions.filter(Boolean).map((item) => String(item).trim())
    : Array.isArray(data.next)
      ? data.next.filter(Boolean).map((item) => String(item).trim())
      : [];
  const relatedTerms = normalizeRelatedTerms(data.relatedTerms || data.terms);

  if (!answer || !whyItMatters || !sourcePointer) {
    return null;
  }

  return {
    answer,
    whyItMatters,
    sourcePointer,
    suggestedNextQuestions,
    relatedTerms
  };
}

export function parseAskResponse(text) {
  const answer = extractSection(text, 'ANSWER');
  const whyItMatters = extractSection(text, 'WHY');
  const sourcePointer = extractSection(text, 'SOURCE');
  const suggestedNextQuestions = toBulletList(extractSection(text, 'NEXT'));
  const relatedTerms = parseRelatedTerms(extractSection(text, 'TERMS'));

  if (!answer || !whyItMatters || !sourcePointer) {
    try {
      const data = parseJsonResponse(text);
      const normalized = normalizeAskJson(data);
      if (normalized) {
        return normalized;
      }
    } catch {
      // Ignore and fall through to a clear error.
    }

    throw new Error('Ask response is missing required sections');
  }

  return {
    answer,
    whyItMatters,
    sourcePointer,
    suggestedNextQuestions,
    relatedTerms
  };
}
