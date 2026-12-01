import { useEffect, useState } from 'react';

/**
 * 给读屏软件的播报：只念一句话，不把通知里的按钮文字一起念出来。
 * 界面上的提醒卡片本身不再是 live region，统一由这里播报。
 */
const bus = typeof EventTarget === 'undefined' ? null : new EventTarget();

export function announce(text: string, urgent = false): void {
  if (!bus || !text) return;
  bus.dispatchEvent(new CustomEvent('say', { detail: { text, urgent } }));
}

export function Announcer() {
  const [polite, setPolite] = useState('');
  const [loud, setLoud] = useState('');
  useEffect(() => {
    if (!bus) return;
    let timer = 0;
    // 同一瞬间发生的几件事合成一次播报，免得后一句把前一句顶掉
    const queue = { polite: [] as string[], loud: [] as string[] };
    const on = (e: Event) => {
      const { text, urgent } = (e as CustomEvent<{ text: string; urgent: boolean }>).detail;
      (urgent ? queue.loud : queue.polite).push(text);
      // 先清空再写入：同一句话再次出现时也会被念出来
      setPolite('');
      setLoud('');
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (queue.loud.length) setLoud(queue.loud.join('\n'));
        if (queue.polite.length) setPolite(queue.polite.join('\n'));
        queue.loud = [];
        queue.polite = [];
      }, 80);
    };
    bus.addEventListener('say', on);
    return () => {
      bus.removeEventListener('say', on);
      window.clearTimeout(timer);
    };
  }, []);
  return (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {polite}
      </div>
      <div className="sr-only" aria-live="assertive" aria-atomic="true">
        {loud}
      </div>
    </>
  );
}
