import { useEffect, useState } from 'react';
import { handbookView } from '../../selectors';
import { useGame } from '../ctx';

const GROUPS = ['dns', 'conn', 'browser', 'safety', 'method'] as const;

/** 怪谈手册：遇到过的网络现象会自动收进来。只解释现象，并写明它不能说明什么。 */
export function Handbook({ focusId }: { focusId?: string | null }) {
  const { state, t } = useGame();
  const cards = handbookView(state);
  const unlocked = cards.filter((c) => c.unlocked);
  const [open, setOpen] = useState<string | null>(focusId ?? unlocked[unlocked.length - 1]?.id ?? null);
  useEffect(() => {
    if (focusId) setOpen(focusId);
  }, [focusId]);
  const cur = cards.find((c) => c.id === open && c.unlocked);

  return (
    <div className="book">
      <nav className="book-list" aria-label={t('hb.list')}>
        <p className="book-count">{t('hb.count', { n: String(unlocked.length), total: String(cards.length) })}</p>
        {GROUPS.map((g) => (
          <div key={g} className="book-group">
            <p className="book-group-title">{t(`hb.group.${g}`)}</p>
            {cards
              .filter((c) => c.group === g)
              .map((c) =>
                c.unlocked ? (
                  <button
                    key={c.id}
                    type="button"
                    className={`book-item ${open === c.id ? 'on' : ''}`}
                    aria-current={open === c.id ? 'true' : undefined}
                    onClick={() => setOpen(c.id)}
                  >
                    {t(`hb.${c.id}.title`)}
                  </button>
                ) : (
                  <span key={c.id} className="book-item locked" aria-label={t('hb.locked')}>
                    ？？？
                  </span>
                ),
              )}
          </div>
        ))}
      </nav>
      <article className="book-page">
        {cur ? (
          <>
            <h3>{t(`hb.${cur.id}.title`)}</h3>
            <section>
              <h4>{t('hb.what')}</h4>
              <p>{t(`hb.${cur.id}.what`)}</p>
            </section>
            <section>
              <h4>{t('hb.seen')}</h4>
              <p>{t(`hb.${cur.id}.seen`)}</p>
            </section>
            <section className="book-careful">
              <h4>⚠ {t('hb.careful')}</h4>
              <p>{t(`hb.${cur.id}.careful`)}</p>
            </section>
          </>
        ) : (
          <p className="muted">{t('hb.empty')}</p>
        )}
      </article>
    </div>
  );
}
