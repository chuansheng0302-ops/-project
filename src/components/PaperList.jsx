function PaperList({ papers, selectedId, compareIds, onSelect, onToggleCompare }) {
  return (
    <aside className="paper-list">
      <div className="paper-list__header">
        <div>
          <span className="eyebrow">Papers</span>
          <h2>论文列表</h2>
          <p>先看差异点和推荐理由，再决定点进哪篇做单篇帮读。</p>
        </div>
      </div>

      <div className="paper-list__items">
        {papers.length ? (
          papers.map((paper) => {
            const isActive = paper.id === selectedId;
            const inCompare = compareIds.includes(paper.id);

            return (
              <article key={paper.id} className={`paper-card ${isActive ? 'paper-card--active' : ''}`}>
                <button type="button" className="paper-card__select" onClick={() => onSelect(paper.id)}>
                  <div className="paper-card__meta">
                    <span>{`${paper.venue} ${paper.year}`}</span>
                    <strong>{paper.matchScore}</strong>
                  </div>
                  <h3>{paper.titleZh || paper.title}</h3>
                  {paper.titleZh && paper.titleZh !== paper.title ? <p className="paper-original-title">{paper.title}</p> : null}
                  <p>{paper.positioning.differentFromOthers}</p>
                  <div className="paper-card__evidence">
                    {paper.evidence.map((item) => (
                      <span key={item} className="evidence-pill">
                        {item}
                      </span>
                    ))}
                  </div>
                </button>

                <div className="paper-card__tags">
                  {paper.tags.map((tag) => (
                    <span key={tag} className="tag">
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="paper-card__footer">
                  <span>{`${paper.recommendationLabel} · ${paper.recommendedReason}`}</span>
                  <button
                    type="button"
                    className={`compare-toggle ${inCompare ? 'compare-toggle--active' : ''}`}
                    onClick={() => onToggleCompare(paper.id)}
                  >
                    {inCompare ? '已加入对比' : '加入对比'}
                  </button>
                </div>
              </article>
            );
          })
        ) : (
          <article className="empty-state-card empty-state-card--compact">
            <h3>当前没有论文列表</h3>
            <p>先回到检索页重新筛选；如果还没有执行真实检索，页面只会展示默认示例内容。</p>
          </article>
        )}
      </div>
    </aside>
  );
}

export default PaperList;
