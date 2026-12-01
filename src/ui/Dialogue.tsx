import type { ReactNode } from 'react';
import { useGame } from './ctx';

export type Speaker = 'mom' | 'me' | 'narr' | 'ajie' | 'lin' | 'ghost';

/** 视觉小说式的对白框：说话人 + 文字 + 操作。 */
export function Dialogue({
  who,
  text,
  children,
}: {
  who: Speaker;
  text: string;
  children?: ReactNode;
}) {
  const { t } = useGame();
  return (
    <div className={`dialogue who-${who}`}>
      {who !== 'narr' && <p className="dialogue-name">{t(`who.${who}`)}</p>}
      <p className="dialogue-text" aria-live="polite">
        {text}
      </p>
      {children && <div className="dialogue-actions">{children}</div>}
    </div>
  );
}
