import { useState } from 'react';
import { fullscreenSupported, toggleFullscreen } from '../platform';
import { useGame } from './ctx';

export function SettingsPanel() {
  const { state, dispatch, t } = useGame();
  const s = state.settings;
  const [fsMsg, setFsMsg] = useState<string | null>(null);
  const fsOk = fullscreenSupported();
  const set = (patch: Partial<typeof s>) => dispatch({ type: 'SET_SETTINGS', settings: patch });

  const onFullscreen = async () => {
    const ok = await toggleFullscreen();
    setFsMsg(ok ? null : t('settings.fullscreenFail'));
  };

  // 普通函数而非组件：避免每次渲染重新挂载导致键盘焦点丢失
  const toggle = (on: boolean, label: string, onClick: () => void, note?: string) => (
    <div className="set-row">
      <button type="button" className="switch" role="switch" aria-checked={on} onClick={onClick}>
        <span className="switch-track" aria-hidden="true">
          <span className="switch-thumb" />
        </span>
        <span>{label}</span>
        <span className="switch-state">{on ? t('common.on') : t('common.off')}</span>
      </button>
      {note && <p className="set-note">{note}</p>}
    </div>
  );

  return (
    <div className="settings" role="group" aria-label={t('settings.title')}>
      <div className="set-row">
        <span className="set-label">{t('settings.lang')}</span>
        <div className="seg" role="group" aria-label={t('settings.lang')}>
          <button type="button" aria-pressed={s.locale === 'zh'} onClick={() => set({ locale: 'zh' })}>
            中文
          </button>
          <button type="button" aria-pressed={s.locale === 'en'} onClick={() => set({ locale: 'en' })}>
            English
          </button>
        </div>
      </div>
      {toggle(s.relaxed, t('settings.relaxed'), () => set({ relaxed: !s.relaxed }), t('settings.relaxedNote'))}
      {toggle(s.unlockAll, t('settings.unlockAll'), () => set({ unlockAll: !s.unlockAll }), t('settings.unlockAllNote'))}
      {toggle(s.reducedMotion, t('settings.motion'), () => set({ reducedMotion: !s.reducedMotion }))}
      {toggle(s.sound, t('settings.sound'), () => set({ sound: !s.sound }))}
      <div className="set-row">
        <button type="button" className="btn" onClick={onFullscreen} disabled={!fsOk}>
          {typeof document !== 'undefined' && document.fullscreenElement
            ? t('settings.fullscreenExit')
            : t('settings.fullscreen')}
        </button>
        {!fsOk && <p className="set-note">{t('settings.fullscreenUnsupported')}</p>}
        {fsMsg && (
          <p className="set-note" role="status">
            {fsMsg}
          </p>
        )}
      </div>
    </div>
  );
}
