function stripCodeFences(text) {
  return String(text)
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
}

function extractJsonObject(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');

  if (start === -1 || end === -1 || end <= start) {
    return text;
  }

  return text.slice(start, end + 1);
}

function removeTrailingCommas(text) {
  return text.replace(/,\s*([}\]])/g, '$1');
}

function escapeRawNewlinesInsideStrings(text) {
  let result = '';
  let inString = false;
  let escaping = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];

    if (escaping) {
      result += char;
      escaping = false;
      continue;
    }

    if (char === '\\') {
      result += char;
      escaping = true;
      continue;
    }

    if (char === '"') {
      result += char;
      inString = !inString;
      continue;
    }

    if (inString && (char === '\n' || char === '\r')) {
      result += char === '\n' ? '\\n' : '\\r';
      continue;
    }

    result += char;
  }

  return result;
}

function escapeInnerQuotesInsideStrings(text) {
  let result = '';
  let inString = false;
  let escaping = false;

  function isLikelyClosingQuote(nextIndex) {
    let lookaheadIndex = nextIndex;
    while (lookaheadIndex < text.length && /\s/.test(text[lookaheadIndex])) {
      lookaheadIndex += 1;
    }

    const nextChar = text[lookaheadIndex] || '';

    if (nextChar === ':' || nextChar === '}' || nextChar === ']' || !nextChar) {
      return true;
    }

    if (nextChar !== ',') {
      return false;
    }

    lookaheadIndex += 1;
    while (lookaheadIndex < text.length && /\s/.test(text[lookaheadIndex])) {
      lookaheadIndex += 1;
    }

    const afterComma = text[lookaheadIndex] || '';
    return (
      afterComma === '"' ||
      afterComma === '{' ||
      afterComma === '[' ||
      afterComma === '}' ||
      afterComma === ']' ||
      afterComma === '-' ||
      /\d/.test(afterComma) ||
      /^[tfn]$/i.test(afterComma)
    );
  }

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];

    if (escaping) {
      result += char;
      escaping = false;
      continue;
    }

    if (char === '\\') {
      result += char;
      escaping = true;
      continue;
    }

    if (char === '"') {
      if (!inString) {
        inString = true;
        result += char;
        continue;
      }

      if (isLikelyClosingQuote(index + 1)) {
        inString = false;
        result += char;
      } else {
        result += '\\"';
      }
      continue;
    }

    result += char;
  }

  return result;
}

function buildCandidates(text) {
  const stripped = stripCodeFences(text);
  const extracted = extractJsonObject(stripped);

  return Array.from(new Set([
    stripped,
    extracted,
    removeTrailingCommas(stripped),
    removeTrailingCommas(extracted),
    escapeRawNewlinesInsideStrings(stripped),
    escapeRawNewlinesInsideStrings(extracted),
    removeTrailingCommas(escapeRawNewlinesInsideStrings(stripped)),
    removeTrailingCommas(escapeRawNewlinesInsideStrings(extracted)),
    escapeInnerQuotesInsideStrings(stripped),
    escapeInnerQuotesInsideStrings(extracted),
    removeTrailingCommas(escapeInnerQuotesInsideStrings(stripped)),
    removeTrailingCommas(escapeInnerQuotesInsideStrings(extracted)),
    escapeInnerQuotesInsideStrings(escapeRawNewlinesInsideStrings(stripped)),
    escapeInnerQuotesInsideStrings(escapeRawNewlinesInsideStrings(extracted)),
    removeTrailingCommas(escapeInnerQuotesInsideStrings(escapeRawNewlinesInsideStrings(stripped))),
    removeTrailingCommas(escapeInnerQuotesInsideStrings(escapeRawNewlinesInsideStrings(extracted)))
  ]));
}

export function parseJsonResponse(text) {
  if (!text) {
    throw new Error('Model returned empty content');
  }

  const candidates = buildCandidates(text);
  let lastError = null;

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error('Model returned invalid JSON');
}
