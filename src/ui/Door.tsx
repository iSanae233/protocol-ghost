import { useEffect, useState } from 'react';
import type { ChapterId } from '../engine/types';
import { clockView } from '../selectors';
import { resetUiMemo } from './Desktop';
import { useGame } from './ctx';
import { DoorArt } from './art';
import { Dialogue, type Speaker } from './Dialogue';

interface Line {
  who: Speaker;
  key: string;
  door: 'open' | 'closed';
  card?: 'day' | 'clock' | 'phone';
}

/** 每一天的玄关开场。家长是善意的；“偷偷开黑”是轻松的喜剧，不是对抗。 */
const SCRIPTS: Record<ChapterId, Line[]> = {
  dns: [
    { who: 'narr', key: 'door.dns.0', door: 'closed', card: 'day' },
    { who: 'mom', key: 'door.dns.2', door: 'open' },
    { who: 'me', key: 'door.dns.4', door: 'open' },
    { who: 'narr', key: 'door.dns.6', door: 'closed', card: 'clock' },
    { who: 'ajie', key: 'door.dns.7', door: 'closed', card: 'phone' },
  ],
  tls: [
    { who: 'narr', key: 'door.tls.0', door: 'closed', card: 'day' },
    { who: 'mom', key: 'door.tls.1', door: 'open' },
    { who: 'me', key: 'door.tls.2', door: 'open' },
    { who: 'narr', key: 'door.tls.4', door: 'closed', card: 'clock' },
    { who: 'ajie', key: 'door.tls.5', door: 'closed', card: 'phone' },
  ],
  combined: [
    { who: 'narr', key: 'door.c.0', door: 'closed', card: 'day' },
    { who: 'mom', key: 'door.c.1', door: 'open' },
    { who: 'narr', key: 'door.c.4', door: 'closed', card: 'clock' },
    { who: 'ghost', key: 'door.c.5', door: 'closed' },
    { who: 'ajie', key: 'door.c.6', door: 'closed', card: 'phone' },
  ],
  wifi: [
    { who: 'narr', key: 'door.wifi.0', door: 'closed', card: 'day' },
    { who: 'mom', key: 'door.wifi.1', door: 'open' },
    { who: 'ghost', key: 'door.wifi.2', door: 'open' },
    { who: 'narr', key: 'door.wifi.3', door: 'closed', card: 'clock' },
    { who: 'ajie', key: 'door.wifi.4', door: 'closed', card: 'phone' },
  ],
  clock: [
    { who: 'narr', key: 'door.clock.0', door: 'closed', card: 'day' },
    { who: 'mom', key: 'door.clock.1', door: 'open' },
    { who: 'me', key: 'door.clock.2', door: 'open' },
    { who: 'narr', key: 'door.clock.3', door: 'closed', card: 'clock' },
    { who: 'lin', key: 'door.clock.4', door: 'closed', card: 'phone' },
  ],
  phish: [
    { who: 'narr', key: 'door.phish.0', door: 'closed', card: 'day' },
    { who: 'mom', key: 'door.phish.1', door: 'open' },
    { who: 'me', key: 'door.phish.2', door: 'open' },
    { who: 'narr', key: 'door.phish.3', door: 'closed', card: 'clock' },
    { who: 'ajie', key: 'door.phish.4', door: 'closed', card: 'phone' },
  ],
  hosts: [
    { who: 'narr', key: 'door.hosts.0', door: 'closed', card: 'day' },
    { who: 'mom', key: 'door.hosts.1', door: 'open' },
    { who: 'me', key: 'door.hosts.2', door: 'open' },
    { who: 'narr', key: 'door.hosts.3', door: 'closed', card: 'clock' },
    { who: 'ajie', key: 'door.hosts.4', door: 'closed', card: 'phone' },
  ],
  portal: [
    { who: 'narr', key: 'door.portal.0', door: 'closed', card: 'day' },
    { who: 'mom', key: 'door.portal.1', door: 'open' },
    { who: 'ghost', key: 'door.portal.2', door: 'open' },
    { who: 'narr', key: 'door.portal.3', door: 'closed', card: 'clock' },
    { who: 'lin', key: 'door.portal.4', door: 'closed', card: 'phone' },
  ],
  proxy: [
    { who: 'narr', key: 'door.proxy.0', door: 'closed', card: 'day' },
    { who: 'mom', key: 'door.proxy.1', door: 'open' },
    { who: 'me', key: 'door.proxy.2', door: 'open' },
    { who: 'narr', key: 'door.proxy.3', door: 'closed', card: 'clock' },
    { who: 'lin', key: 'door.proxy.4', door: 'closed', card: 'phone' },
  ],
  bandwidth: [
    { who: 'narr', key: 'door.bw.0', door: 'closed', card: 'day' },
    { who: 'mom', key: 'door.bw.1', door: 'open' },
    { who: 'ghost', key: 'door.bw.2', door: 'open' },
    { who: 'narr', key: 'door.bw.3', door: 'closed', card: 'clock' },
    { who: 'ajie', key: 'door.bw.4', door: 'closed', card: 'phone' },
  ],
};

export function Door() {
  const { state, dispatch, t } = useGame();
  const [i, setI] = useState(0);
  // 新的一天：清空桌面上的界面记忆
  useEffect(() => resetUiMemo(), []);
  const lines = SCRIPTS[state.current];
  const line = lines[i];
  const last = i === lines.length - 1;
  const next = () => (last ? dispatch({ type: 'FINISH_INTRO' }) : setI(i + 1));
  const phoneLine = lines.find((l) => l.card === 'phone' && l.who !== 'me');

  return (
    <main className="scene-screen door-screen" aria-label={t('door.aria')}>
      <h1 className="sr-only">
        {t(`day.${state.current}.num`)} · {t(`day.${state.current}.title`)}
      </h1>
      <div className="scene-stage">
        <DoorArt variant={line.door} />
        {line.card === 'day' && (
          <div className="card-overlay sleep" aria-hidden="true">
            <span className="card-zzz">{t(`day.${state.current}.num`)}</span>
            <span className="card-title">{t(`day.${state.current}.title`)}</span>
          </div>
        )}
        {line.card === 'clock' && (
          <div className="card-overlay sleep" aria-hidden="true">
            <span className="card-zzz">⏰</span>
            <span className="card-clock">{clockView(state).start}</span>
          </div>
        )}
        {line.card === 'phone' && phoneLine && (
          <div className="card-overlay phone" aria-hidden="true">
            <div className="mini-phone">
              <p className="mini-phone-app">{t('app.chat')}</p>
              <p className="mini-phone-msg">
                <b>{t(`who.${phoneLine.who}`)}</b> {t(phoneLine.key)}
              </p>
            </div>
          </div>
        )}
      </div>

      <button type="button" className="btn skip" onClick={() => dispatch({ type: 'FINISH_INTRO' })}>
        {t('common.skip')} ⏭
      </button>

      <Dialogue who={line.who} text={t(line.key)}>
        <button type="button" className="btn btn-primary" onClick={next} autoFocus key={i}>
          {last ? t('door.go') : t('common.continue')} ▶
        </button>
        <span className="dialogue-count" aria-hidden="true">
          {i + 1}/{lines.length}
        </span>
      </Dialogue>
    </main>
  );
}
