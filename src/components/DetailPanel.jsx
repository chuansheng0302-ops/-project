import NoticeBanner from './NoticeBanner';
import ReadingProgress from './ReadingProgress';

function DetailSection({ title, subtitle, children, sourcePointer }) {
  return (
    <section className="detail-section">
      <div className="detail-section__header">
        <h3>{title}</h3>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      <div>{children}</div>
      {sourcePointer ? <div className="source-pointer">{`建议回原文看：${sourcePointer}`}</div> : null}
    </section>
  );
}

function FoldSection({ title, subtitle, children, sourcePointer }) {
  return (
    <details className="fold-section">
      <summary>
        <div>
          <strong>{title}</strong>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        <span>展开查看更多</span>
      </summary>
      <div className="fold-section__body">
        {children}
        {sourcePointer ? <div className="source-pointer">{`建议回原文看：${sourcePointer}`}</div> : null}
      </div>
    </details>
  );
}

function DetailPanel({
  paper,
  analysis,
  loading,
  error,
  runtimeMode,
  notice,
  progress,
  askInput,
  isAsking,
  onAskInputChange,
  onAskSubmit,
  onToggleProgress,
  onAskQuestion,
  onRefresh
}) {
  if (!paper) {
    return <section className="detail-panel">暂无可展示论文。</section>;
  }

  const detail = analysis ?? {
    oneLiner: paper.summary.oneLiner,
    abstractZh: paper.summary.abstractZh,
    innovations: paper.summary.innovations,
    methodSteps: paper.summary.methodSteps,
    experiments: paper.summary.experiments,
    stageDecision: paper.stageVerdict,
    fitTags: paper.suitableFor,
    provider: runtimeMode,
    providerComment: runtimeMode === 'api'
      ? '接口结果未返回时，使用本地结构化信息兜底。'
      : '当前展示的是本地 mock 兜底内容。'
  };

  return (
    <section className="detail-panel">
      <header className="detail-panel__header">
        <div>
          <span className="eyebrow">帮读结果</span>
          <h2>{paper.titleZh || paper.title}</h2>
          {paper.titleZh && paper.titleZh !== paper.title ? <p className="paper-original-title">{paper.title}</p> : null}
          <p>{`${paper.authors.join(' · ')} · ${paper.venue} ${paper.year}`}</p>
        </div>

        <div className="detail-panel__scoreBlock">
          <div className="detail-panel__score">
            <strong>{paper.matchScore}</strong>
            <span>{paper.relevance}</span>
          </div>
          <div className={`stage-pill ${detail.stageDecision.label === '适合当前阶段' ? 'stage-pill--good' : ''}`}>
            <strong>{paper.recommendationLabel}</strong>
            <span>{paper.readingTime}</span>
          </div>
        </div>
      </header>

      <div className="detail-toolbar">
        <div className="detail-toolbar__meta">
          <span>{`模式：${runtimeMode}`}</span>
          <span>{`帮读模型：${detail.provider}`}</span>
          <span>{detail.providerComment}</span>
        </div>
        <button type="button" className="secondary-button" onClick={onRefresh} disabled={loading}>
          {loading ? '生成中...' : '重新生成当前论文解读'}
        </button>
      </div>

      <NoticeBanner tone={notice.tone} title={notice.title} description={notice.description} />
      {error ? <div className="error-banner">{error}</div> : null}

      <ReadingProgress progress={progress} onToggle={onToggleProgress} />

      <DetailSection
        title="推荐依据"
        subtitle="不只给总分，也把为什么推荐拆成更可解释的几个维度。"
        sourcePointer="先对照摘要、引言和相关工作，确认论文到底解决了什么问题、适合什么任务。"
      >
        <div className="match-grid">
          {paper.matchBreakdown.map((item) => (
            <article key={item.label} className="detail-subcard">
              <span className="detail-subcard__title">{item.label}</span>
              <strong className="detail-subcard__value">{item.value}</strong>
              <p>{item.detail}</p>
            </article>
          ))}
        </div>
      </DetailSection>

      <DetailSection
        title="3 句话读懂论文"
        subtitle="先建立“问题 - 方法 - 证据”的主线，再进入细节。"
        sourcePointer={paper.readingGuide.originalFocus[0]}
      >
        <div className="three-line-grid">
          <article className="highlight-card">
            <span>论文要解决的问题</span>
            <p>{paper.understanding.problem}</p>
          </article>
          <article className="highlight-card">
            <span>论文怎么做</span>
            <p>{paper.understanding.method}</p>
          </article>
          <article className="highlight-card">
            <span>论文证明了什么</span>
            <p>{paper.understanding.evidence}</p>
          </article>
        </div>
      </DetailSection>

      <DetailSection
        title="这篇论文在领域中的位置"
        subtitle="很多人不是看不懂细节，而是不知道它处在整条路线的哪里。"
        sourcePointer="建议回原文先看引言和相关工作，确认作者把自己放在什么路线里。"
      >
        <div className="position-grid">
          <article className="highlight-card">
            <span>技术路线</span>
            <p>{paper.route.label}</p>
          </article>
          <article className="highlight-card">
            <span>论文角色</span>
            <p>{paper.positioning.role}</p>
          </article>
          <article className="highlight-card">
            <span>为什么值得看</span>
            <p>{paper.positioning.fieldLine}</p>
          </article>
          <article className="highlight-card highlight-card--wide">
            <span>和其他论文最不一样的地方</span>
            <p>{paper.positioning.differentFromOthers}</p>
          </article>
        </div>
      </DetailSection>

      <DetailSection
        title="方法主线与设计动机"
        subtitle="不只告诉你做了什么，还告诉你作者为什么要这样设计。"
        sourcePointer="建议回原文看方法图、网络结构图和作者对设计选择的解释。"
      >
        <div className="dual-panel">
          <article className="detail-subcard">
            <span className="detail-subcard__title">方法主线</span>
            <ol className="detail-list detail-list--ordered">
              {detail.methodSteps.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </article>
          <article className="detail-subcard">
            <span className="detail-subcard__title">设计动机</span>
            <ul className="detail-list">
              {paper.designMotivation.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        </div>
      </DetailSection>

      <DetailSection
        title="这篇论文适合你做什么"
        subtitle="用任务语言来回答它对你到底有没有用。"
        sourcePointer="建议结合实验设置、开源实现和主结果表，一起判断这篇论文是否值得现在投入时间。"
      >
        <div className="taskfit-grid">
          {paper.taskFit.map((item) => (
            <article key={item.label} className={`taskfit-card ${item.recommended ? 'taskfit-card--active' : ''}`}>
              <div className="taskfit-card__top">
                <strong>{item.label}</strong>
                <span>{item.recommended ? '适合' : '次优'}</span>
              </div>
              <p>{item.reason}</p>
            </article>
          ))}
        </div>
      </DetailSection>

      <FoldSection
        title="实验到底在回答什么问题"
        subtitle="首次进入先不用看太细，需要时再展开。"
        sourcePointer="建议回原文看主结果表和消融实验小节，对照看作者到底想验证什么。"
      >
        <div className="experiment-grid">
          {paper.experimentQuestions.map((item) => (
            <article key={item.question} className="experiment-card">
              <span>要验证的问题</span>
              <h4>{item.question}</h4>
              <p>{`怎么验证：${item.setup}`}</p>
              <p>{`结果是什么：${item.takeaway}`}</p>
              <p>{`对你意味着什么：${item.takeaway}`}</p>
            </article>
          ))}
        </div>
      </FoldSection>

      <FoldSection
        title="继续追问论文"
        subtitle="遇到不懂的地方，不要停在静态卡片里。"
        sourcePointer="追问后尽量回到方法图、主结果表和实现细节小节确认。"
      >
        <div className="followup-layout">
          <article className="detail-subcard">
            <span className="detail-subcard__title">快捷追问</span>
            <div className="prompt-grid">
              {paper.readingGuide.followUpQuestions.map((item) => (
                <button key={item} type="button" className="prompt-chip prompt-chip--button" onClick={() => onAskQuestion(item)}>
                  {item}
                </button>
              ))}
            </div>
          </article>
          <article className="detail-subcard">
            <span className="detail-subcard__title">直接输入问题</span>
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
                placeholder="对这篇论文哪里没看懂？可以直接问方法、实验、术语、复现问题。"
              />
              <button type="submit" className="primary-button" disabled={isAsking || !askInput.trim()}>
                {isAsking ? '回答中...' : '发送问题'}
              </button>
            </form>
          </article>
          <article className="detail-subcard">
            <span className="detail-subcard__title">读之前先补什么</span>
            <ul className="detail-list">
              {paper.readingGuide.prerequisites.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
          <article className="detail-subcard detail-subcard--wide">
            <span className="detail-subcard__title">带着什么问题去读原文</span>
            <ul className="detail-list">
              {paper.readingGuide.originalFocus.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
          <article className="detail-subcard detail-subcard--wide">
            <span className="detail-subcard__title">术语解释</span>
            <div className="glossary-grid">
              {paper.readingGuide.glossary.map((item) => (
                <div key={item.term} className="glossary-item">
                  <strong>{item.term}</strong>
                  <p>{item.explanation}</p>
                </div>
              ))}
            </div>
          </article>
        </div>
      </FoldSection>

      <FoldSection
        title="摘要翻译与关键结论"
        subtitle="摘要仍然保留，但不再抢主线理解的位置。"
        sourcePointer="如果想补细节，再回原文摘要、实验设置和结论部分逐项对照。"
      >
        <div className="detail-panel__body">
          <article className="detail-subcard detail-subcard--wide">
            <span className="detail-subcard__title">中文摘要</span>
            <p>{detail.abstractZh}</p>
          </article>
          <article className="detail-subcard">
            <span className="detail-subcard__title">创新点</span>
            <ul className="detail-list">
              {detail.innovations.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
          <article className="detail-subcard">
            <span className="detail-subcard__title">实验结论</span>
            <ul className="detail-list">
              {detail.experiments.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        </div>
      </FoldSection>
    </section>
  );
}

export default DetailPanel;
