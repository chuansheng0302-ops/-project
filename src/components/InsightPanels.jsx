import NoticeBanner from './NoticeBanner';

function InsightPanels({
  comparisonPapers,
  comparison,
  readingOrder,
  notes,
  tableRows,
  comparisonRows,
  terminology,
  actionSuggestions,
  loading,
  error,
  runtimeMode,
  notice,
  askInput,
  isAsking,
  onAskInputChange,
  onAskSubmit,
  onAskQuestion,
  onRefresh
}) {
  const routeMap = new Map();
  const displayNotes = notes.length
    ? notes
    : comparisonPapers.map((paper) => `${paper.titleZh || paper.title}：${paper.summary.noteFocus}`);
  const displayTableRows = tableRows.length
    ? tableRows
    : comparisonPapers.map((paper) => ({
        id: paper.id,
        year: paper.year,
        method: paper.titleZh || paper.title,
        datasets: paper.datasets.join(' / '),
        openSource: paper.openSource,
        pros: paper.summary.strengths[0],
        cons: paper.summary.weaknesses[0]
      }));

  comparisonPapers.forEach((paper) => {
    if (!routeMap.has(paper.route.id)) {
      routeMap.set(paper.route.id, {
        id: paper.route.id,
        title: paper.route.label,
        description: paper.route.description,
        papers: []
      });
    }

    routeMap.get(paper.route.id).papers.push(paper);
  });

  const routeGroups = [...routeMap.values()];

  return (
    <section className="insight-layout-wrap">
      <div className="insight-toolbar">
        <div className="detail-toolbar__meta">
          <span>{`分析模式：${runtimeMode}`}</span>
          <span>{`当前对比论文：${comparisonPapers.length} 篇`}</span>
        </div>
        <button type="button" className="secondary-button" onClick={onRefresh} disabled={loading}>
          {loading ? '生成中...' : '重新生成对比结论'}
        </button>
      </div>

      <NoticeBanner tone={notice.tone} title={notice.title} description={notice.description} />
      {error ? <div className="error-banner">{error}</div> : null}

      <section className="insight-layout insight-layout--stacked">
        <article className="insight-card insight-card--wide">
          <div className="section-heading">
            <div>
              <h3>基于你当前阶段的明确行动建议</h3>
              <span>不只告诉你差异，还直接告诉你下一步先做什么。</span>
            </div>
          </div>
          <div className="action-grid">
            {actionSuggestions.map((item) => (
              <article key={item.title} className="action-card">
                <span>{item.title}</span>
                <p>{item.detail}</p>
              </article>
            ))}
          </div>
        </article>

        <article className="insight-card insight-card--wide">
          <div className="section-heading">
            <div>
              <h3>先看技术路线分组</h3>
              <span>这些论文不一定在同一维度竞争，先按路线看更容易建立比较框架。</span>
            </div>
          </div>
          <div className="route-grid">
            {routeGroups.map((group) => (
              <article key={group.id} className="route-card">
                <span className="route-card__eyebrow">技术路线</span>
                <h3>{group.title}</h3>
                <p>{group.description}</p>
                <ul className="detail-list route-card__list">
                  {group.papers.map((paper) => (
                    <li key={paper.id}>{`${paper.titleZh || paper.title}：${paper.positioning.differentFromOthers}`}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </article>

        <article className="insight-card insight-card--wide">
          <div className="section-heading">
            <div>
              <h3>核心差异总结</h3>
              <span>对比页最重要的不是重复摘要，而是说明每篇最不一样的地方。</span>
            </div>
          </div>
          <div className="difference-grid">
            {comparisonPapers.map((paper) => (
              <article key={paper.id} className="difference-card">
                <span>{paper.route.label}</span>
                <h4>{paper.titleZh || paper.title}</h4>
                {paper.titleZh && paper.titleZh !== paper.title ? <p className="paper-original-title">{paper.title}</p> : null}
                <p>{paper.positioning.differentFromOthers}</p>
              </article>
            ))}
          </div>
          <ul className="detail-list compare-list">
            {comparison.highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="insight-card__footnote">{comparison.providerComment}</p>
        </article>

        <article className="insight-card">
          <div className="section-heading">
            <div>
              <h3>建议阅读顺序</h3>
              <span>不只告诉你先读谁，还告诉你为什么。</span>
            </div>
          </div>
          <div className="reading-order">
            {readingOrder.map((item) => (
              <div key={item.id} className="reading-order__item">
                <strong>{item.order}</strong>
                <div>
                  <h4>{item.title}</h4>
                  <p>{item.reason}</p>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="insight-card">
          <div className="section-heading">
            <div>
              <h3>术语快速理解</h3>
              <span>统一解释路线里的高频概念，减少来回跳转。</span>
            </div>
          </div>
          <div className="glossary-grid">
            {terminology.map((item) => (
              <div key={item.term} className="glossary-item">
                <strong>{item.term}</strong>
                <p>{item.explanation}</p>
              </div>
            ))}
          </div>
        </article>

        <article className="insight-card">
          <div className="section-heading">
            <div>
              <h3>自动生成笔记</h3>
              <span>尽量面向学习与复现，而不只是摘要压缩。</span>
            </div>
          </div>
          <ul className="detail-list">
            {displayNotes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>

        <article className="insight-card insight-card--wide">
          <div className="section-heading">
            <div>
              <h3>决策表</h3>
              <span>不再只是罗列事实，而是直接帮助你判断“该不该读、先读谁”。</span>
            </div>
          </div>
          <div className="table-wrap">
            <table className="paper-table">
              <thead>
                <tr>
                  <th>论文</th>
                  <th>技术路线</th>
                  <th>核心思想</th>
                  <th>最大优点</th>
                  <th>主要代价</th>
                  <th>适合阶段</th>
                  <th>建议用途</th>
                  <th>阅读顺序</th>
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.title}</td>
                    <td>{row.route}</td>
                    <td>{row.coreIdea}</td>
                    <td>{row.advantage}</td>
                    <td>{row.tradeoff}</td>
                    <td>{`${row.stageFit}，${row.stageReason}`}</td>
                    <td>{row.usage}</td>
                    <td>{`${row.readingOrder}，${row.readingReason}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="insight-card insight-card--wide">
          <div className="section-heading">
            <div>
              <h3>自动整理表格</h3>
              <span>保留结构化表格，方便你后续做综述、笔记或复现实验记录。</span>
            </div>
          </div>
          <div className="table-wrap">
            <table className="paper-table paper-table--compact">
              <thead>
                <tr>
                  <th>年份</th>
                  <th>方法</th>
                  <th>数据集</th>
                  <th>是否开源</th>
                  <th>优点</th>
                  <th>缺点</th>
                </tr>
              </thead>
              <tbody>
                {displayTableRows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.year}</td>
                    <td>{row.method}</td>
                    <td>{row.datasets}</td>
                    <td>{row.openSource}</td>
                    <td>{row.pros}</td>
                    <td>{row.cons}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="insight-card insight-card--wide">
          <div className="section-heading">
            <div>
              <h3>还有疑问？</h3>
              <span>直接围绕当前对比组继续追问，而不是退出页面重新思考。</span>
            </div>
          </div>
          <div className="prompt-grid">
            {[
              '这几篇论文真正差在哪？',
              '如果我只复现一篇，先复现哪篇？',
              '如果时间有限，哪篇可以先略过？'
            ].map((item) => (
              <button key={item} type="button" className="prompt-chip prompt-chip--button" onClick={() => onAskQuestion(item)}>
                {item}
              </button>
            ))}
          </div>
          <form
            className="inline-ask-form"
            onSubmit={(event) => {
              event.preventDefault();
              onAskSubmit();
            }}
          >
            <textarea
              rows="4"
              value={askInput}
              onChange={(event) => onAskInputChange(event.target.value)}
              placeholder="也可以直接问：哪篇更适合先复现、哪篇更适合写 related work、哪篇路线更值得跟。"
            />
            <button type="submit" className="primary-button" disabled={isAsking || !askInput.trim()}>
              {isAsking ? '回答中...' : '发送问题'}
            </button>
          </form>
        </article>
      </section>
    </section>
  );
}

export default InsightPanels;
