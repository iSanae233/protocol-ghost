import type { ReactNode } from 'react';
import { useGame } from '../ctx';
import { AppIcon, GhostArt } from '../art';

export type AppId = 'browser' | 'terminal' | 'chat' | 'book';

export function Window({
  id,
  title,
  z,
  active,
  onFocus,
  onMin,
  onClose,
  children,
  haunted = false,
}: {
  id: AppId;
  title: string;
  z: number;
  active: boolean;
  onFocus: () => void;
  onMin: () => void;
  onClose: () => void;
  children: ReactNode;
  /** 玩家已经在这个应用里看到了还没解决的故障：一只幽灵漂在标题栏上 */
  haunted?: boolean;
}) {
  const { t } = useGame();
  return (
    <section
      className={`win win-${id} ${active ? 'active' : ''} ${haunted ? 'haunted' : ''}`}
      style={{ zIndex: 10 + z }}
      aria-label={title}
      onMouseDown={onFocus}
      onFocusCapture={onFocus}
    >
      <header className="win-bar">
        <span className="win-title">
          <AppIcon app={id} size={18} /> {title}
          {haunted && (
            <span className="win-ghost" aria-label={t('win.haunted')}>
              <GhostArt size={26} />
            </span>
          )}
        </span>
        <span className="win-ctrls">
          <button type="button" className="win-btn" onClick={onMin} aria-label={t('win.minX', { title })}>
            –
          </button>
          <button type="button" className="win-btn close" onClick={onClose} aria-label={t('win.closeX', { title })}>
            ×
          </button>
        </span>
      </header>
      <div className="win-body">{children}</div>
    </section>
  );
}
