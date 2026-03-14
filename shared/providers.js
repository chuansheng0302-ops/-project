export const UNIVERSAL_PROVIDER = {
  id: 'universal',
  title: '万能接口',
  role: '统一模型网关 / 单接口配置'
};

export const PROVIDER_IDS = [UNIVERSAL_PROVIDER.id];

export const PROVIDER_LABELS = {
  [UNIVERSAL_PROVIDER.id]: UNIVERSAL_PROVIDER.title
};

export const DEFAULT_PROVIDER_ROUTING = {
  summary: UNIVERSAL_PROVIDER.id,
  longContext: UNIVERSAL_PROVIDER.id,
  engineering: UNIVERSAL_PROVIDER.id
};
