import { debriefView } from '../selectors';
import { useGame } from './ctx';
import { DayGhost } from './art';

/** 通关复盘：盖在桌面上的一个窗口。原因（模拟真值）只在这里揭晓。 */
export function Debrief() {
  const { state, dispatch, t } = useGame();
  const v = debriefView(state);
  if (!v) return null;
  const c = v.chapter;
  // 规则编号（HOME-SAFE-01 等）用不断行连字符显示
  const nb = (p: Record<string, string>) => Object.fromEntries(Object.entries(p).map(([k, x]) => [k, x.replace(/-/g, '\u2011')]));
  // 观察文字以“来源：”开头时，前面已经有来源标签，不再重复
  const noPrefix = (src: string, text: string) => {
    const label = t(`obs.source.${src}`);
    for (const sep of ['：', ': ']) if (text.startsWith(label + sep)) return text.slice(label.length + sep.length);
    return text;
  };

  return (
    <div className="modal-backdrop">
      <section className="win modal debrief" role="dialog" aria-modal="true" aria-labelledby="deb-h">
        <header className="win-bar">
          <span className="win-title">🎃 {t('deb.bar', { day: t(`day.${c}.num`) })}</span>
        </header>
        <div className="win-body deb-body">
          <div className="deb-hero">
            <DayGhost kind={c} size={72} className="float" />
            <div>
              <h2 id="deb-h">{t(`deb.${c}.title`)}</h2>
              <p>
                {state.settings.relaxed
                  ? t('deb.timeRelaxed', { used: String(v.used) })
                  : t('deb.time', { used: String(v.used), left: String(v.left) })}
              </p>
            </div>
          </div>

          <ul className="stars" aria-label={t('stars.aria')}>
            {(
              [
                ['clear', true],
                ['precise', v.stars.precise],
                ['grounded', v.stars.grounded],
              ] as const
            ).map(([k, on]) => (
              <li key={k} className={on ? 'on' : 'off'}>
                <span className="star" aria-hidden="true">
                  {on ? '★' : '☆'}
                </span>
                <span>
                  <b>{t(`stars.${k}`)}</b>
                  <span className="star-why">{t(`stars.${k}.${on ? 'yes' : 'no'}.${c}`)}</span>
                </span>
              </li>
            ))}
          </ul>

          {/* 先给一句话结论；详细的因果链、观察和要点折叠起来，想看再展开 */}
          <p className="deb-short">
            <b>{t('deb.shortLabel')}</b>
            {t(`deb.${c}.short`)}
          </p>
          <details className="deb-more">
            <summary>{t('deb.more')}</summary>
          <div className="deb-grid">
            <section className="deb-card truth">
              <h3>{t('deb.why')}</h3>
              <ol className="flow">
                {v.flow.map((f) => (
                  <li key={f.key} className={f.tone ?? ''}>
                    {t(f.key, nb(v.params))}
                  </li>
                ))}
              </ol>
              <ul className="deb-truth">
                {v.truth.map((k) => (
                  <li key={k}>{t(k, nb(v.params))}</li>
                ))}
              </ul>
            </section>

            <section className="deb-card">
              <h3>{t('deb.seen')}</h3>
              {v.seen.length === 0 && !v.after ? (
                <p className="muted small">{t('deb.seenNone')}</p>
              ) : (
                <ul className="seen-list">
                  {v.seen.map((o) => (
                    <li key={o.id}>
                      <span className="seen-src">{t(`obs.source.${o.source}`)}</span>
                      {noPrefix(o.source, t(o.textKey, nb({ ...o.params, cat: o.params.cat ? t(`cat.${o.params.cat}`) : '' })))}
                    </li>
                  ))}
                  {v.after && (
                    <li className="seen-good">
                      <span className="seen-src">{t(`obs.source.${v.after.source}`)}</span>
                      {noPrefix(v.after.source, t(v.after.textKey, nb(v.after.params)))}
                    </li>
                  )}
                </ul>
              )}
              {v.notes.map((k) => (
                <p key={k} className="callout">
                  {t(k)}
                </p>
              ))}
              {v.usedHints > 0 && <p className="muted small">{t('deb.hints', { n: String(v.usedHints) })}</p>}

              <h3>{t('deb.lessons')}</h3>
              <ul>
                {v.lessons.map((k) => (
                  <li key={k}>{t(k)}</li>
                ))}
              </ul>
            </section>
          </div>
          </details>
        </div>
        <footer className="win-foot">
          <button type="button" className="btn btn-primary" autoFocus onClick={() => dispatch({ type: 'NEXT_CHAPTER' })}>
            {v.isLast ? t('deb.ending') : t('deb.nextDay')} ▶
          </button>
          <button type="button" className="btn" onClick={() => dispatch({ type: 'GOTO', scene: 'desktop' })}>
            {t('deb.keep')}
          </button>
          <button type="button" className="btn" onClick={() => dispatch({ type: 'RESET_CHAPTER' })}>
            ↺ {t('deb.replay')}
          </button>
          <button type="button" className="btn" onClick={() => dispatch({ type: 'GOTO', scene: 'title' })}>
            {t('deb.toTitle')}
          </button>
        </footer>
      </section>
    </div>
  );
}
