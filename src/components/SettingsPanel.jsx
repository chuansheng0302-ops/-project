import { UNIVERSAL_PROVIDER } from '../../shared/providers.js';

function SettingsPanel({
  apiHint,
  runtimeSettings,
  availableModels,
  isTestingConnections,
  isLoadingModels,
  connectionResult,
  connectionError,
  modelListError,
  onRuntimeSettingChange,
  onTestConnections,
  onLoadModels
}) {
  const state = connectionResult?.status || 'untested';
  const labelMap = {
    connected: '可用',
    missing_config: '未配置',
    failed: '调用失败',
    untested: '未检测'
  };

  return (
    <section className="settings-page">
      <section className="settings-card surface">
        <div className="settings-card__header">
          <div>
            <span className="eyebrow">Settings</span>
            <h2>统一接口设置</h2>
            <p>
              这里填的才是你真正要接的模型接口。正常情况下只需要 API 地址、API Key 和 Model。
            </p>
          </div>

          <article className="stat-card stat-card--soft">
            <div className="stat-card__top">
              <strong>接入方式</strong>
              <span>统一 API</span>
            </div>
            <p>普通使用默认走统一 API 接口，本地演示模式仅保留给开发调试，不再在页面里暴露。</p>
          </article>
        </div>

        <div className="settings-tip">
          <strong>接入说明</strong>
          <p>{apiHint}</p>
        </div>

        {modelListError ? <div className="error-banner">{modelListError}</div> : null}

        <div className="settings-grid">
          <label className="field">
            <span>API 地址</span>
            <input
              type="text"
              value={runtimeSettings.universalBaseUrl}
              onChange={(event) => onRuntimeSettingChange('universalBaseUrl', event.target.value)}
              placeholder="例如：https://your-gateway.example.com"
            />
            <small>填写网关根地址即可，不要手动补 `/v1/chat/completions`。</small>
          </label>

          <label className="field">
            <span>API Key</span>
            <input
              type="password"
              value={runtimeSettings.universalApiKey}
              onChange={(event) => onRuntimeSettingChange('universalApiKey', event.target.value)}
              placeholder="sk-..."
            />
          </label>

          <label className="field">
            <span>Model</span>
            <input
              type="text"
              list="universal-models"
              value={runtimeSettings.universalModel}
              onChange={(event) => onRuntimeSettingChange('universalModel', event.target.value)}
              placeholder="先拉模型列表，或直接手动输入"
            />
            <small>{availableModels.length ? `已加载 ${availableModels.length} 个模型` : '网关不支持列模型时，也可以直接手动输入。'}</small>
          </label>
        </div>

        <datalist id="universal-models">
          {availableModels.map((model) => (
            <option key={model} value={model} />
          ))}
        </datalist>

        <div className="settings-actions">
          <button type="button" className="secondary-button" onClick={onLoadModels} disabled={isLoadingModels}>
            {isLoadingModels ? '拉取中...' : '获取可用模型'}
          </button>
          <button type="button" className="primary-button" onClick={onTestConnections} disabled={isTestingConnections}>
            {isTestingConnections ? '检测中...' : '连接测试'}
          </button>
        </div>
      </section>

      <section className="settings-card surface">
        <div className="section-heading">
          <div>
            <h3>连接状态</h3>
            <span>现在只测这一条统一接口，不再分 ChatGPT、Gemini、Claude。</span>
          </div>
        </div>

        {connectionError ? <div className="error-banner">{connectionError}</div> : null}

        <article className={`connection-card connection-card--${state}`}>
          <div className="connection-card__top">
            <strong>{UNIVERSAL_PROVIDER.title}</strong>
            <span>{labelMap[state]}</span>
          </div>
          <p>{UNIVERSAL_PROVIDER.role}</p>
          <small>{connectionResult?.message || '还没有进行连接测试。'}</small>
        </article>
      </section>

      <details className="advanced-card surface">
        <summary>高级设置：后端代理</summary>
        <div className="advanced-card__body">
          <p>
            “后端 API” 是这个项目自己的本地代理，用来转发浏览器请求。开发环境默认直接走同源 `/api` 代理到 `http://localhost:3000`，一般不用你手填。
          </p>
          <label className="field">
            <span>自定义后端地址（选填）</span>
            <input
              type="text"
              value={runtimeSettings.apiBase}
              onChange={(event) => onRuntimeSettingChange('apiBase', event.target.value)}
              placeholder="留空即可；只有你把后端部署到其他地址时才需要填写"
            />
          </label>
        </div>
      </details>
    </section>
  );
}

export default SettingsPanel;
