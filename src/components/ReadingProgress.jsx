const STEP_LABELS = {
  problem: '已知道问题',
  method: '已理解方法',
  experiment: '已理解实验',
  source: '可回到原文'
};

function ReadingProgress({ progress, onToggle }) {
  const steps = Object.entries(STEP_LABELS);
  const completed = steps.filter(([key]) => progress[key]).length;

  return (
    <section className="progress-card">
      <div className="section-heading">
        <div>
          <h3>阅读 / 理解进度</h3>
          <span>{`已完成 ${completed} / ${steps.length}`}</span>
        </div>
      </div>

      <div className="progress-steps">
        {steps.map(([key, label], index) => (
          <button
            key={key}
            type="button"
            className={progress[key] ? 'progress-step progress-step--done' : 'progress-step'}
            onClick={() => onToggle(key)}
          >
            <strong>{index + 1}</strong>
            <span>{label}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export default ReadingProgress;
