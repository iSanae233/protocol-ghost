import { useState } from 'react';
import { clockView } from '../selectors';
import { useGame } from './ctx';
import { RoomArt } from './art';
import { Dialogue, type Speaker } from './Dialogue';

type Spot = 'window' | 'poster' | 'router' | 'phone' | 'candy';

/** 热区位置（相对 1600×900 的舞台，百分比）。 */
const SPOTS: { id: Spot; who: Speaker; left: number; top: number; w: number; h: number }[] = [
  { id: 'window', who: 'narr', left: 6.9, top: 12.2, w: 27.5, h: 40 },
  { id: 'poster', who: 'narr', left: 40.6, top: 13.3, w: 12.5, h: 28.9 },
  { id: 'router', who: 'ghost', left: 62.4, top: 22, w: 12.5, h: 11.6 },
  { id: 'phone', who: 'narr', left: 42, top: 48.2, w: 3.4, h: 9.6 },
  { id: 'candy', who: 'narr', left: 75.2, top: 51, w: 7.2, h: 7.4 },
];

export function Room() {
  const { state, dispatch, t } = useGame();
  const [said, setSaid] = useState<{ who: Speaker; key: string } | null>(null);
  const clock = clockView(state);
  // 路由器与手机的台词每天不同，其余物件不变
  const lineKey = (id: Spot) => (id === 'router' || id === 'phone' ? `room.${id}Line.${state.current}` : `room.${id}Line`);

  return (
    <main className="scene-screen room-screen" aria-labelledby="room-h">
      <h1 id="room-h" className="sr-only">
        {t('room.title')}
      </h1>
      <div className="scene-stage">
        <RoomArt />
        {SPOTS.map((s) => (
          <button
            key={s.id}
            type="button"
            className="hotspot"
            style={{ left: `${s.left}%`, top: `${s.top}%`, width: `${s.w}%`, height: `${s.h}%` }}
            onClick={() => setSaid({ who: s.who, key: lineKey(s.id) })}
          >
            <span className="hotspot-tag">{t(`room.${s.id}`)}</span>
          </button>
        ))}
        <button
          type="button"
          className="hotspot hotspot-main"
          style={{ left: '47.5%', top: '29.8%', width: '22.5%', height: '25.8%' }}
          onClick={() => dispatch({ type: 'GOTO', scene: 'desktop' })}
          aria-label={t('room.sit')}
        >
          <span className="hotspot-tag">{t('room.sit')}</span>
        </button>
      </div>

      <div className="hud">
        <button type="button" className="btn btn-ghost" onClick={() => dispatch({ type: 'GOTO', scene: 'title' })}>
          ← {t('room.toTitle')}
        </button>
        <p className="hud-clock">
          <b>{clock.label}</b> · {t('clock.home', { time: clock.home })}
        </p>
      </div>

      <Dialogue who={said?.who ?? 'narr'} text={t(said?.key ?? `room.idle.${state.current}`)}>
        <button type="button" className="btn btn-primary" autoFocus onClick={() => dispatch({ type: 'GOTO', scene: 'desktop' })}>
          💻 {t('room.sit')}
        </button>
        <div className="spot-list" role="group" aria-label={t('room.look')}>
          {SPOTS.map((s) => (
            <button key={s.id} type="button" className="btn btn-small" onClick={() => setSaid({ who: s.who, key: lineKey(s.id) })}>
              {t(`room.${s.id}`)}
            </button>
          ))}
        </div>
      </Dialogue>
    </main>
  );
}
