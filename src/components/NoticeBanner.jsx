function NoticeBanner({ tone = 'info', title, description }) {
  return (
    <div className={`notice-banner notice-banner--${tone}`}>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}

export default NoticeBanner;
