function AskDrawer({
  open,
  title,
  placeholder,
  messages,
  inputValue,
  quickQuestions,
  onOpen,
  onClose,
  onInputChange,
  onQuickQuestion,
  onSubmit,
  isSending
}) {
  return (
    <>
      <button type="button" className="ask-fab" onClick={open ? onClose : onOpen}>
        {open ? '收起追问窗口' : '论文追问助手'}
      </button>

      {open ? (
        <aside className="ask-drawer">
          <div className="ask-drawer__header">
            <div>
              <span className="eyebrow">Ask</span>
              <h3>{title}</h3>
              <p>围绕当前论文、当前对比组和你的阶段继续追问。</p>
            </div>
            <button type="button" className="secondary-button" onClick={onClose}>
              关闭
            </button>
          </div>

          <div className="ask-drawer__quick">
            {quickQuestions.map((item) => (
              <button key={item} type="button" className="prompt-chip prompt-chip--button" onClick={() => onQuickQuestion(item)}>
                {item}
              </button>
            ))}
          </div>

          <div className="ask-drawer__messages">
            {messages.length ? (
              messages.map((message, index) => (
                <article
                  key={`${message.role}-${index}`}
                  className={message.role === 'user' ? 'chat-bubble chat-bubble--user' : 'chat-bubble chat-bubble--assistant'}
                >
                  <strong>{message.role === 'user' ? '你' : '追问助手'}</strong>
                  <p>{message.content}</p>
                  {message.whyItMatters ? <p>{`为什么重要：${message.whyItMatters}`}</p> : null}
                  {message.sourcePointer ? <p>{`建议回原文看：${message.sourcePointer}`}</p> : null}
                  {message.relatedTerms?.length ? (
                    <div className="chat-bubble__terms">
                      {message.relatedTerms.map((item) => (
                        <span key={item.term} className="evidence-pill">{`${item.term}：${item.explanation}`}</span>
                      ))}
                    </div>
                  ) : null}
                </article>
              ))
            ) : (
              <div className="ask-drawer__empty">
                <p>还没有开始追问。可以直接问“这篇论文到底在讲什么”或者“如果我只看一节先看哪里”。</p>
              </div>
            )}
          </div>

          <form
            className="ask-drawer__composer"
            onSubmit={(event) => {
              event.preventDefault();
              onSubmit();
            }}
          >
            <textarea
              rows="3"
              value={inputValue}
              onChange={(event) => onInputChange(event.target.value)}
              placeholder={placeholder}
            />
            <button type="submit" className="primary-button" disabled={isSending || !inputValue.trim()}>
              {isSending ? '回答中...' : '发送问题'}
            </button>
          </form>
        </aside>
      ) : null}
    </>
  );
}

export default AskDrawer;
