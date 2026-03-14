export const RUNTIME_SETTINGS_STORAGE_KEY = 'paper-reading-assistant-runtime-settings';

const DEFAULT_RUNTIME_SETTINGS = {
  apiBase: '',
  universalApiKey: '',
  universalBaseUrl: '',
  universalModel: ''
};

function normalizeText(value) {
  return String(value || '').trim();
}

function sanitizeRuntimeSettings(settings = {}) {
  return {
    apiBase: normalizeText(settings.apiBase).replace(/\/$/, ''),
    universalApiKey: normalizeText(settings.universalApiKey),
    universalBaseUrl: normalizeText(settings.universalBaseUrl).replace(/\/$/, ''),
    universalModel: normalizeText(settings.universalModel)
  };
}

export function getStoredRuntimeSettings() {
  if (typeof window === 'undefined') {
    return DEFAULT_RUNTIME_SETTINGS;
  }

  const rawValue = window.localStorage.getItem(RUNTIME_SETTINGS_STORAGE_KEY);
  if (!rawValue) {
    return DEFAULT_RUNTIME_SETTINGS;
  }

  try {
    const parsed = JSON.parse(rawValue);
    return { ...DEFAULT_RUNTIME_SETTINGS, ...sanitizeRuntimeSettings(parsed) };
  } catch {
    return DEFAULT_RUNTIME_SETTINGS;
  }
}

export function setStoredRuntimeSettings(settings) {
  if (typeof window === 'undefined') {
    return;
  }

  const sanitized = sanitizeRuntimeSettings(settings);
  window.localStorage.setItem(RUNTIME_SETTINGS_STORAGE_KEY, JSON.stringify(sanitized));
}

export function getApiBase() {
  const runtimeValue = getStoredRuntimeSettings().apiBase;
  if (runtimeValue) {
    return runtimeValue;
  }

  return normalizeText(import.meta.env.VITE_ASSISTANT_API_BASE || '').replace(/\/$/, '');
}

export function buildRuntimeConfigPayload(settings) {
  const sanitized = sanitizeRuntimeSettings(settings);
  const runtimeConfig = {};

  if (sanitized.universalApiKey || sanitized.universalBaseUrl || sanitized.universalModel) {
    runtimeConfig.universal = {
      ...(sanitized.universalApiKey ? { apiKey: sanitized.universalApiKey } : {}),
      ...(sanitized.universalBaseUrl ? { baseUrl: sanitized.universalBaseUrl } : {}),
      ...(sanitized.universalModel ? { model: sanitized.universalModel } : {})
    };
  }

  return runtimeConfig;
}
