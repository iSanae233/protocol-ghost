import { chapterList } from '../selectors';
import { useGame } from './ctx';
import { GhostSilhouette, WallpaperArt } from './art';
import { SettingsPanel } from './Settings';

export function Title() {
  const { state, dispatch, t } = useGame();
  const list = chapterList(state);
  const started = state.cleared.length > 0;

  return (
    <main className="title-screen" aria-labelledby="game-title">
      <div className="sky-bg" aria-hidden="true">
        <WallpaperArt />
        <div className="title-ghosts">
          <GhostSilhouette />
          <GhostSilhouette />
          <GhostSilhouette />
        </div>
      </div>
      <div className="title-card">
        <h1 id="game-title" className="logo">
          Protocol <span>Ghost</span>
        </h1>
        <p className="logo-sub">{t('title.sub')}</p>
        <p className="logo-pitch">{t('title.pitch')}</p>
        <button type="button" className="btn btn-primary btn-big" autoFocus onClick={() => dispatch({ type: 'START' })}>
          {started ? t('title.restart') : t('title.start')}
        </button>

        {(started || state.settings.unlockAll) && (
          <div className="days" role="group" aria-label={t('title.days')}>
            {list.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`day ${c.cleared ? 'cleared' : ''}`}
                disabled={!c.unlocked}
                onClick={() => dispatch({ type: 'SELECT_CHAPTER', chapter: c.id })}
              >
                <span className="day-num">{t(`day.${c.id}.num`)}</span>
                <span className="day-title">{t(`day.${c.id}.title`)}</span>
                <span className="day-state">
                  {c.cleared ? (
                    <span aria-label={t('stars.count', { n: String(c.stars) })}>{'★'.repeat(c.stars) + '☆'.repeat(3 - c.stars)}</span>
                  ) : c.unlocked ? (
                    t('title.play')
                  ) : (
                    `🔒 ${t('title.locked')}`
                  )}
                </span>
              </button>
            ))}
          </div>
        )}

        <details className="title-settings">
          <summary>⚙ {t('settings.title')}</summary>
          <SettingsPanel />
        </details>
        {!state.settings.unlockAll && <p className="fine">{t('title.judgeHint')}</p>}
        <p className="fine">{t('sim.badge')}</p>
      </div>
    </main>
  );
}
