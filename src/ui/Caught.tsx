import { useState } from 'react';
import { clockView } from '../selectors';
import { useGame } from './ctx';
import { DoorArt } from './art';
import { Dialogue, type Speaker } from './Dialogue';

export function Caught() {
  const { state, dispatch, t } = useGame();
  const [i, setI] = useState(0);
  const c = state.current;
  const lines: { who: Speaker; key: string }[] = [
    { who: 'narr', key: 'caught.1' },
    { who: 'mom', key: `caught.${c}.2` },
    { who: 'me', key: `caught.${c}.3` },
    { who: 'ghost', key: 'caught.4' },
    { who: 'narr', key: `caught.${c}.5` },
  ];
  const last = i === lines.length - 1;
  const line = lines[i];
  const clock = clockView(state);
  const retry = () => dispatch({ type: 'RESET_CHAPTER' });

  return (
    <main className="scene-screen caught-screen" aria-label={t('caught.aria')}>
      <div className="scene-stage">
        <DoorArt variant="caught" />
        <div className="clock-stamp" aria-hidden="true">
          {clock.home}
        </div>
      </div>
      <Dialogue who={line.who} text={t(line.key)}>
        {!last ? (
          <>
            <button type="button" className="btn btn-primary" autoFocus key={i} onClick={() => setI(i + 1)}>
              {t('common.continue')} ▶
            </button>
            <button type="button" className="btn" onClick={() => setI(lines.length - 1)}>
              {t('common.skip')}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn btn-primary" autoFocus onClick={retry}>
              ↺ {t('caught.retry', { time: clock.start })}
            </button>
            {!state.settings.relaxed && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  dispatch({ type: 'SET_SETTINGS', settings: { relaxed: true } });
                  retry();
                }}
              >
                {t('caught.relaxed')}
              </button>
            )}
            <button type="button" className="btn" onClick={() => dispatch({ type: 'GOTO', scene: 'title' })}>
              {t('caught.title')}
            </button>
          </>
        )}
      </Dialogue>
    </main>
  );
}
