# Backend Contract

Frontend API mode calls three endpoints:

- `POST /api/assistant/read`
- `POST /api/assistant/compare`
- `POST /api/assistant/organize`
- `POST /api/assistant/test-connections`

Supported providers currently include `chatgpt`, `gemini`, `codex`, and `claude`.
Provider routing is passed from the frontend and can be extended later.

## `POST /api/assistant/read`

Request body:

```json
{
  "direction": "human pose estimation",
  "needs": "find baseline papers",
  "stage": "reproduction",
  "providers": {
    "summary": "chatgpt",
    "longContext": "gemini",
    "engineering": "codex"
  },
  "selectedPaper": {}
}
```

Response body:

```json
{
  "provider": "chatgpt",
  "oneLiner": "...",
  "abstractZh": "...",
  "innovations": ["..."],
  "methodSteps": ["..."],
  "experiments": ["..."],
  "stageDecision": {
    "label": "适合当前阶段",
    "detail": "..."
  },
  "fitTags": ["baseline", "方法借鉴"],
  "providerComment": "..."
}
```

## `POST /api/assistant/compare`

Request body:

```json
{
  "direction": "human pose estimation",
  "needs": "compare baseline choices",
  "stage": "reproduction",
  "providers": {
    "summary": "chatgpt",
    "longContext": "claude",
    "engineering": "codex"
  },
  "comparePapers": []
}
```

Response body:

```json
{
  "provider": "claude",
  "highlights": ["..."],
  "providerComment": "..."
}
```

## `POST /api/assistant/organize`

Request body:

```json
{
  "direction": "human pose estimation",
  "needs": "organize reading order and notes",
  "stage": "reproduction",
  "providers": {
    "summary": "chatgpt",
    "longContext": "gemini",
    "engineering": "codex"
  },
  "selectedPaper": {},
  "comparePapers": [],
  "allPapers": []
}
```

Response body:

```json
{
  "provider": "codex",
  "readingOrder": [
    {
      "id": "simple-baselines",
      "order": 1,
      "title": "...",
      "reason": "..."
    }
  ],
  "notes": ["..."],
  "tableRows": [
    {
      "id": "simple-baselines",
      "year": 2018,
      "method": "...",
      "datasets": "COCO / MPII",
      "openSource": "是",
      "pros": "...",
      "cons": "..."
    }
  ]
}
```

## `POST /api/assistant/test-connections`

Request body:

```json
{
  "providers": ["chatgpt", "gemini", "codex", "claude"]
}
```

Response body:

```json
{
  "ok": false,
  "results": [
    {
      "provider": "claude",
      "ok": false,
      "status": "missing_config",
      "message": "Missing ANTHROPIC_API_KEY"
    }
  ]
}
```

Keep all provider API keys on the server. Never expose them to the browser.
