function SearchPanel({
  direction,
  needs,
  stage,
  stages,
  apiHint,
  resultCount,
  compareCount,
  autoPickedTitle,
  previewPapers,
  routeRecommendations,
  readingOrder,
  isGenerating,
  searchError,
  hasPendingSearchChanges,
  onDirectionChange,
  onNeedsChange,
  onStageChange,
  onSearch,
  onOpenReading,
  onOpenInsights,
  onOpenSettings,
  onPickPaper
}) {
  return (
    <section className="search-page">
      <section className="hero-card surface">
        <div className="hero-card__copy">
          <span className="eyebrow">Search</span>
          <h2>先回答你应该读哪条路线，再决定看哪篇论文</h2>
          <p>
            当前检索页不再只是展示论文卡片，而是先给你推荐路线、推荐理由和建议阅读顺序，帮助你更快选对论文。
          </p>
        </div>

        <div className="hero-card__side">
          <article className="stat-card">
            <div className="stat-card__top">
              <strong>检索来源</strong>
              <span>API</span>
            </div>
            <p>当前界面只保留统一 API 入口，本地演示模式不再在用户界面显示。</p>
          </article>

          <article className="stat-card stat-card--soft">
            <div className="stat-card__top">
              <strong>当前检索状态</strong>
              <button type="button" className="link-button" onClick={onOpenSettings}>
                打开设置
              </button>
            </div>
            <p>{apiHint}</p>
            <div className="search-panel__meta">
              <span>{`当前结果 ${resultCount} 篇`}</span>
              <span>{`对比池 ${compareCount} 篇`}</span>
              <span>{`默认首选：${autoPickedTitle}`}</span>
            </div>
          </article>
        </div>
      </section>

      <section className="search-form-card surface">
        <div className="search-form-card__header">
          <div>
            <span className="eyebrow">Search Form</span>
            <h2>输入研究方向和当前任务</h2>
            <p>先说方向和你当前最想解决的问题，系统再按“是否适合现在读”来排序。</p>
          </div>
        </div>

        {searchError ? <div className="error-banner">{searchError}</div> : null}
        {hasPendingSearchChanges && !searchError ? (
          <div className="hint-banner">你已经修改了检索条件，但还没重新点“开始筛选”，下面仍然是上一次检索结果。</div>
        ) : null}

        <div className="search-form-grid">
          <label className="field field--wide">
            <span>研究方向</span>
            <input
              type="text"
              value={direction}
              onChange={(event) => onDirectionChange(event.target.value)}
              placeholder="例如：人体姿态估计 / 多模态检索 / 视觉大模型"
            />
          </label>

          <label className="field field--compact">
            <span>当前阶段</span>
            <select value={stage} onChange={(event) => onStageChange(event.target.value)}>
              {stages.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field field--wide">
            <span>你的需求</span>
            <textarea
              rows="4"
              value={needs}
              onChange={(event) => onNeedsChange(event.target.value)}
              placeholder="例如：想先找适合做 baseline 的论文，再自动生成阅读顺序和实验结论摘要"
            />
          </label>
        </div>

        <div className="search-form-card__footer">
          <button type="button" className="primary-button" onClick={onSearch} disabled={isGenerating}>
            {isGenerating ? '生成中...' : '开始筛选'}
          </button>

          <div className="quick-links">
            <button type="button" className="secondary-button" onClick={onOpenReading}>
              去帮读页
            </button>
            <button type="button" className="secondary-button" onClick={onOpenInsights}>
              去对比整理页
            </button>
            <button type="button" className="secondary-button" onClick={onOpenSettings}>
              去设置页
            </button>
          </div>
        </div>
      </section>

      <section className="route-section surface">
        <div className="section-heading">
          <div>
            <h3>推荐路线</h3>
            <span>先理解哪些论文属于同一条技术路线，再决定先读哪一篇。</span>
          </div>
        </div>

        <div className="route-grid">
          {routeRecommendations.length ? (
            routeRecommendations.map((route) => (
              <article key={route.id} className="route-card">
                <span className="route-card__eyebrow">技术路线</span>
                <h3>{route.title}</h3>
                <p>{route.description}</p>
                <ul className="detail-list route-card__list">
                  <li>{`推荐先读：${route.firstPaperTitle}`}</li>
                  <li>{route.reason}</li>
                  <li>{route.difference}</li>
                </ul>
              </article>
            ))
          ) : (
            <article className="empty-state-card">
              <h3>还没有新的检索结果</h3>
              <p>如果你刚修改了方向但结果为空，通常说明真实检索失败了，或者你还没有重新点击“开始筛选”。</p>
            </article>
          )}
        </div>
      </section>

      <section className="preview-layout">
        <section className="preview-section surface">
          <div className="section-heading">
            <div>
              <h3>推荐结果预览</h3>
              <span>每篇都先说“它和其他论文最不一样的地方”。</span>
            </div>
          </div>

          <div className="preview-grid preview-grid--stacked">
            {previewPapers.length ? (
              previewPapers.map((paper) => (
                <article key={paper.id} className="preview-card preview-card--wide">
                  <div className="preview-card__top">
                    <span>{`${paper.venue} ${paper.year}`}</span>
                    <strong>{paper.matchScore}</strong>
                  </div>
                  <h3>{paper.titleZh || paper.title}</h3>
                  {paper.titleZh && paper.titleZh !== paper.title ? <p className="paper-original-title">{paper.title}</p> : null}
                  <p>{paper.positioning.differentFromOthers}</p>
                  <div className="paper-card__tags">
                    {paper.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className="tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="preview-card__evidence">
                    {paper.evidence.map((item) => (
                      <span key={item} className="evidence-pill">
                        {item}
                      </span>
                    ))}
                  </div>
                  <div className="preview-card__footer">
                    <span>{`${paper.recommendationLabel} · ${paper.recommendedReason}`}</span>
                    <button type="button" className="link-button" onClick={() => onPickPaper(paper.id)}>
                      查看帮读
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <article className="empty-state-card">
                <h3>当前没有可展示的论文</h3>
                <p>先检查是否切到了 API 模式，再确认后端服务正常、研究方向足够具体。</p>
              </article>
            )}
          </div>
        </section>

        <section className="reading-order-card surface">
          <div className="section-heading">
            <div>
              <h3>建议阅读顺序</h3>
              <span>降低上手门槛，先建立主线，再补高精度和新路线。</span>
            </div>
          </div>

          <div className="reading-order">
            {readingOrder.length ? (
              readingOrder.map((item) => (
                <div key={item.id} className="reading-order__item">
                  <strong>{item.order}</strong>
                  <div>
                    <h4>{item.title}</h4>
                    <p>{item.reason}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="empty-state-card empty-state-card--compact">
                <h3>还没有阅读顺序</h3>
                <p>等检索返回新论文后，这里会自动生成建议阅读顺序。</p>
              </div>
            )}
          </div>
        </section>
      </section>
    </section>
  );
}

export default SearchPanel;
