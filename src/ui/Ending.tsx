import { useState } from 'react';
import { CHAPTERS } from '../engine/types';
import { handbookView } from '../selectors';
import { useGame } from './ctx';
import { DoorArt } from './art';
import { Dialogue, type Speaker } from './Dialogue';

/** 按三天的最好星级合计，决定结局里管家小幽和妈妈的那两句 */
export type Rank = 'perfect' | 'good' | 'ok';
export const MAX_STARS = CHAPTERS.length * 3;
export const rankOf = (total: number): Rank => (total >= MAX_STARS ? 'perfect' : total >= (MAX_STARS * 2) / 3 ? 'good' : 'ok');

export function Ending() {
  const { state, dispatch, t } = useGame();
  const [i, setI] = useState(0);
  const total = CHAPTERS.reduce((n, c) => n + (state.best[c] ?? 0), 0);
  const rank = rankOf(total);
  const cards = handbookView(state);
  const got = cards.filter((c) => c.unlocked).length;

  const lines: { who: Speaker; key: string }[] = [
    { who: 'narr', key: 'end.1' },
    { who: 'mom', key: 'end.2' },
    { who: 'me', key: 'end.3' },
    { who: 'mom', key: `end.4.${rank}` },
    { who: 'ghost', key: `end.5.${rank}` },
    { who: 'narr', key: 'end.6' },
  ];
  const last = i === lines.length - 1;
  const line = lines[i];

  return (
    <main className="scene-screen ending-screen" aria-label={t('end.aria')}>
      <div className="scene-stage">
        <DoorArt variant="dusk" />
      </div>

      {last && (
        <section className="ending-card" aria-labelledby="end-h">
          <h2 id="end-h">🎃 {t('end.thanks')}</h2>
          <p className="ending-rank">{t(`end.rank.${rank}`)}</p>
          <ul className="ending-rows">
            {CHAPTERS.map((c) => (
              <li key={c}>
                <span>
                  {t(`day.${c}.num`)} · {t(`day.${c}.title`)}
                </span>
                <span className="stars-inline" aria-label={t('stars.count', { n: String(state.best[c] ?? 0) })}>
                  {'★'.repeat(state.best[c] ?? 0) + '☆'.repeat(3 - (state.best[c] ?? 0))}
                </span>
              </li>
            ))}
            <li>
              <span>{t('end.total')}</span>
              <b>{t('end.totalN', { n: String(total), max: String(MAX_STARS) })}</b>
            </li>
            <li>
              <span>{t('app.book')}</span>
              <b>{t('hb.count', { n: String(got), total: String(cards.length) })}</b>
            </li>
          </ul>
          {(total < MAX_STARS || got < cards.length) && <p className="muted small">{t('end.replay')}</p>}
        </section>
      )}

      <Dialogue who={line.who} text={t(line.key)}>
        {!last ? (
          <button type="button" className="btn btn-primary" autoFocus key={i} onClick={() => setI(i + 1)}>
            {t('common.continue')} ▶
          </button>
        ) : (
          <button type="button" className="btn btn-primary" autoFocus onClick={() => dispatch({ type: 'GOTO', scene: 'title' })}>
            {t('end.title')}
          </button>
        )}
      </Dialogue>
    </main>
  );
}
