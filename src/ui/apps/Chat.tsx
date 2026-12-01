import { useEffect, useRef } from 'react';
import { chatView, cur } from '../../selectors';
import { useGame } from '../ctx';

/**
 * 南瓜开黑队：类似 Galgame 的对话。底部是回复选项，选了就发出去，同学会接着回。
 * 选项只推进故事、给出线索，不决定通关，也不消耗游戏时间。消息里的网址可以直接打开。
 */
export function Chat({ open }: { open: (url: string) => void }) {
  const { state, dispatch, t } = useGame();
  const { msgs, options } = chatView(state);
  const ch = cur(state);
  const logRef = useRef<HTMLOListElement>(null);

  // 只滚动聊天记录自己：回复选项变多变少时，最新一条也不会被挡住
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs.length, options.length]);

  return (
    <div className="chat">
      <ol className="chat-log" aria-live="polite" ref={logRef}>
        {msgs.map((m) => (
          <li key={m.id} className={`msg ${m.who === 'me' ? 'mine' : ''}`}>
            {m.who !== 'me' && (
              <span className={`avatar av-${m.who}`} aria-hidden="true">
                {t(`who.${m.who}`).slice(0, 1)}
              </span>
            )}
            <div className="bubble-msg">
              <p className="msg-meta">
                {t(`who.${m.who}`)} {m.time && <span className="muted">{m.time}</span>}
              </p>
              <p>{t(m.key)}</p>
              {m.link && (
                <button type="button" className="msg-link" onClick={() => open(m.link!)}>
                  🔗 {m.link}
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>

      <div className="choices" role="group" aria-label={t('chat.reply')}>
        {options.length > 0 ? (
          <>
            <p className="choices-title">{t('chat.reply')}</p>
            {options.map((o, i) => (
              <button key={o.id} type="button" className="choice-btn" onClick={() => dispatch({ type: 'CHAT', option: o.id })}>
                <span className="choice-num" aria-hidden="true">
                  {i + 1}
                </span>
                {t(o.key)}
              </button>
            ))}
          </>
        ) : (
          <p className="muted small">
            {ch.status === 'cleared' ? t(`chat.done.${state.current}`) : t(`chat.waiting.${state.current}`)}
          </p>
        )}
      </div>
    </div>
  );
}
