import { useEffect, useRef, useState } from 'react';
import { cur } from '../selectors';
import { sfx } from '../platform';
import { useGame } from './ctx';
import { GhostSilhouette } from './art';

/**
 * 闹鬼层：只在玩家“已经看到”某个故障现象的那一刻出现，不会提前暴露原因。
 * - 第一次看到故障：屏幕闪一下，幽灵剪影飘过（haunt）；
 * - 任务真正完成：幽灵化成烟散开（dispel）。
 * 动画只表现结果，不决定任何判定。减少动态效果时不播放动画（静态标记仍在各个工具里）。
 */
const isAnomaly = (id: string) =>
  /^visit\..*\.(fail|reset|partial|refused|proxy|portal)$/.test(id) ||
  /^probe\..*\.reset$/.test(id) ||
  id === 'console.join' ||
  id === 'net.event.blocked' ||
  id === 'filter.block' ||
  id === 'filter.img.block';

type Fx = { kind: 'haunt' | 'dispel'; seq: number } | null;

export function Haunt() {
  const { state } = useGame();
  const ch = cur(state);
  const ids = Object.keys(ch.observed).filter(isAnomaly);
  const count = ids.length;
  const prev = useRef({ count, verified: ch.verified, chapter: state.current });
  const [fx, setFx] = useState<Fx>(null);
  const seq = useRef(0);

  useEffect(() => {
    const p = prev.current;
    prev.current = { count, verified: ch.verified, chapter: state.current };
    if (p.chapter !== state.current) return;
    let kind: 'haunt' | 'dispel' | null = null;
    if (ch.verified && !p.verified) kind = 'dispel';
    else if (count > p.count) kind = 'haunt';
    if (!kind) return;
    if (state.settings.sound) sfx(kind);
    if (state.settings.reducedMotion) return;
    seq.current += 1;
    setFx({ kind, seq: seq.current });
    const id = window.setTimeout(() => setFx(null), kind === 'dispel' ? 1600 : 1300);
    return () => window.clearTimeout(id);
  }, [count, ch.verified, state.current, state.settings.sound, state.settings.reducedMotion]);

  if (!fx) return null;
  return (
    <div className={`haunt-fx fx-${fx.kind}`} key={fx.seq} aria-hidden="true">
      <div className="haunt-flicker" />
      <div className="haunt-ghost">
        <GhostSilhouette />
      </div>
      {fx.kind === 'dispel' && (
        <div className="haunt-puffs">
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} style={{ ['--i' as string]: i }} />
          ))}
        </div>
      )}
    </div>
  );
}
