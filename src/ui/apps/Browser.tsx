import { useEffect, useRef, useState } from 'react';
import { CERT_FROM, CERT_ISSUER, CERT_NAMES, ROUTER_HOST, WRONG_DATE, insecure, isKnownDomain, onCafe } from '../../levels/world';
import { bookmarks, consoleLines, cur, extBlocked, hasExtension, netRows, pageFor } from '../../selectors';
import { useGame } from '../ctx';
import { PumpkinIcon } from '../art';
import { ErrorPage, RouterUnreachable, SitePage } from './sites';
import { RouterAdmin } from './RouterAdmin';

export const NEWTAB = 'newtab';

export function normalizeUrl(raw: string): string {
  const v = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/+$/, '');
  if (!v) return NEWTAB;
  if (v === 'router.home') return ROUTER_HOST;
  return v;
}

export function pageTitleKey(url: string): string {
  if (url === NEWTAB) return 'web.newtab';
  if (url === ROUTER_HOST) return 'web.routerTitle';
  if (isKnownDomain(url)) return `dom.${url}`;
  return 'web.unknown.title';
}

type Pop = null | 'menu' | 'ext' | 'cert';

export function Browser({ url, navigate }: { url: string; navigate: (u: string) => void }) {
  const { state, dispatch, t } = useGame();
  const [draft, setDraft] = useState(url === NEWTAB ? '' : url);
  const [devtools, setDevtools] = useState(false);
  const [devTab, setDevTab] = useState<'net' | 'console'>('net');
  const [pop, setPop] = useState<Pop>(null);
  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => setDraft(url === NEWTAB ? '' : url), [url]);

  const ch = cur(state);
  const known = isKnownDomain(url);
  const kind = known ? pageFor(state, url) : null;
  const ext = hasExtension(state);
  const blocked = extBlocked(state);
  const unsafe = known && insecure(state.current, ch, url);
  // 第八天：连在咖啡馆的网络里，家里的路由器后台打不开
  const routerAway = url === ROUTER_HOST && onCafe(state.current, ch);
  useEffect(() => {
    if (routerAway) dispatch({ type: 'ROUTER_STATUS' });
  }, [routerAway, dispatch]);

  // 打开开发者工具 = 查看这个页面背后的请求（引擎记录观察）
  useEffect(() => {
    if (devtools && known) dispatch({ type: 'DEVTOOLS', domain: url });
  }, [devtools, known, url, ch.eventLoad, dispatch]);
  // 打开扩展弹窗 = 查看它拦了什么
  useEffect(() => {
    if (pop === 'ext') dispatch({ type: 'EXT_VIEW' });
    if (pop === 'cert' && known) dispatch({ type: 'VIEW_CERT', domain: url });
  }, [pop, url, known, dispatch]);
  // 点到工具栏外就收起弹出层
  useEffect(() => {
    if (!pop) return;
    const onDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) setPop(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPop(null);
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [pop]);

  const rows = known ? netRows(state, url) : [];
  const logs = known ? consoleLines(state, url) : [];

  return (
    <div className="browser">
      <div className="browser-bar" ref={barRef}>
        <button type="button" className="icon-btn" onClick={() => navigate(NEWTAB)} aria-label={t('web.home')} title={t('web.home')}>
          ⌂
        </button>
        <button type="button" className="icon-btn" onClick={() => navigate(url)} aria-label={t('web.reload')} title={t('web.reload')}>
          ⟳
        </button>
        <form
          className="addr-form"
          onSubmit={(e) => {
            e.preventDefault();
            navigate(draft);
          }}
        >
          <label className="sr-only" htmlFor="addr">
            {t('web.addr')}
          </label>
          <button
            type="button"
            className="addr-lock"
            disabled={!known}
            aria-expanded={pop === 'cert'}
            aria-label={t('cert.open')}
            title={t('cert.open')}
            onClick={() => setPop(pop === 'cert' ? null : 'cert')}
          >
            {url === ROUTER_HOST ? 'ⓘ' : kind === 'ok' && !unsafe ? '🔒' : '⚠'}
          </button>
          {unsafe && <span className="addr-unsafe">{t('web.notSecure')}</span>}
          <input
            id="addr"
            className="addr-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t('web.addrPlaceholder')}
            autoComplete="off"
            spellCheck={false}
          />
        </form>
        {ext && (
          <button
            type="button"
            className={`icon-btn ext-btn ${pop === 'ext' ? 'on' : ''}`}
            aria-expanded={pop === 'ext'}
            onClick={() => setPop(pop === 'ext' ? null : 'ext')}
            aria-label={t('ext.name')}
            title={t('ext.name')}
          >
            🛡{blocked.length > 0 && <span className="ext-badge">{blocked.length}</span>}
          </button>
        )}
        <button
          type="button"
          className={`icon-btn ${devtools ? 'on' : ''}`}
          aria-pressed={devtools}
          onClick={() => setDevtools(!devtools)}
          aria-label={t('dev.toggle')}
          title={t('dev.toggle')}
        >
          🔧
        </button>
        <button
          type="button"
          className={`icon-btn ${pop === 'menu' ? 'on' : ''}`}
          aria-expanded={pop === 'menu'}
          onClick={() => setPop(pop === 'menu' ? null : 'menu')}
          aria-label={t('web.menu')}
          title={t('web.menu')}
        >
          ⋮
        </button>

        {pop === 'ext' && (
          <div className="pop ext-pop" role="dialog" aria-label={t('ext.name')}>
            <p className="pop-title">🛡 {t('ext.name')}</p>
            <p className="muted small">{t('ext.by')}</p>
            {ch.extMode !== 'none' ? (
              <p>{t(`ext.mode.${ch.extMode}`)}</p>
            ) : !known ? (
              <p>{t('ext.none')}</p>
            ) : blocked.length === 0 ? (
              <p>{t('ext.nothing', { site: url })}</p>
            ) : (
              <>
                <p>{t('ext.count', { n: String(blocked.length), site: url })}</p>
                <ul className="ext-list">
                  {blocked.map((b) => (
                    <li key={b.item}>
                      <code>{b.item}</code>
                      <span className="muted small">{t('ext.rule', { rule: b.rule })}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {ch.extMode === 'none' && (
              <div className="ext-actions">
                {blocked.length > 0 && (
                  <button type="button" className="btn btn-small" onClick={() => dispatch({ type: 'EXT_SET', mode: 'script' })}>
                    {t('ext.allowScript')}
                  </button>
                )}
                {known && (
                  <button type="button" className="btn btn-small" onClick={() => dispatch({ type: 'EXT_SET', mode: 'site' })}>
                    {t('ext.pause', { site: url })}
                  </button>
                )}
                <button type="button" className="btn btn-small" onClick={() => dispatch({ type: 'EXT_SET', mode: 'all' })}>
                  {t('ext.pauseAll')}
                </button>
              </div>
            )}
          </div>
        )}

        {pop === 'menu' && (
          <div className="pop menu-pop" role="dialog" aria-label={t('web.menu')}>
            <p className="pop-title">{t('web.settings')}</p>
            <p className="muted small">{t('web.lab')}</p>
            <button
              type="button"
              className="switch"
              role="switch"
              aria-checked={ch.quicEnabled}
              onClick={() => dispatch({ type: 'SET_QUIC', enabled: !ch.quicEnabled })}
            >
              <span className="switch-track" aria-hidden="true">
                <span className="switch-thumb" />
              </span>
              <span>{t('web.quic')}</span>
              <span className="switch-state">{ch.quicEnabled ? t('common.on') : t('common.off')}</span>
            </button>
            <p className="muted small">{t('web.quicNote')}</p>
            <hr />
            <button type="button" className="btn btn-small" onClick={() => dispatch({ type: 'CLEAR_CACHE' })}>
              🧹 {t('web.clearCache')}
            </button>
          </div>
        )}

        {pop === 'cert' && known && (
          <div className="pop cert-pop" role="dialog" aria-label={t('cert.title')}>
            <p className="pop-title">🔒 {t('cert.title')}</p>
            {kind === 'reset' ? (
              <p>{t('cert.none', { domain: url })}</p>
            ) : kind === 'certdate' || unsafe ? (
              <>
                <p className="bad-text">{t('cert.notyet')}</p>
                <table className="kv">
                  <tbody>
                    <tr>
                      <th scope="row">{t('cert.from')}</th>
                      <td>{CERT_FROM}</td>
                    </tr>
                    <tr>
                      <th scope="row">{t('cert.pcDate')}</th>
                      <td className="bad-text">{WRONG_DATE}</td>
                    </tr>
                  </tbody>
                </table>
              </>
            ) : kind === 'ok' ? (
              <>
                <p className="muted small">{t('cert.issuedBy', { ca: CERT_ISSUER(url) })}</p>
                <p>
                  <code>{url}</code> · {t('cert.valid')}
                </p>
                <p className="muted small">{t('cert.names')}</p>
                <ul className="ext-list">
                  {(CERT_NAMES[url] ?? [url]).map((n) => (
                    <li key={n}>
                      <code>{n}</code>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p>{t('cert.nodns')}</p>
            )}
          </div>
        )}
      </div>

      <nav className="bookmarks" aria-label={t('web.bookmarks')}>
        {bookmarks(state).map((d) => (
          <button key={d} type="button" className="bm" onClick={() => navigate(d)}>
            {t(`dom.${d}`)}
          </button>
        ))}
      </nav>

      <div className={`browser-split ${devtools ? 'with-dev' : ''}`}>
        <div className="browser-view">
          {url === NEWTAB && (
            <div className="newtab">
              <p className="newtab-logo">
                <PumpkinIcon size={44} /> {t('web.search')}
              </p>
              <div className="tiles">
                {bookmarks(state).map((d) => (
                  <button key={d} type="button" className="tile" onClick={() => navigate(d)}>
                    <span className="tile-ico" aria-hidden="true">
                      {t(`dom.${d}`).slice(0, 1)}
                    </span>
                    <span>{t(`dom.${d}`)}</span>
                    <span className="muted small">{d}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {url === ROUTER_HOST && (routerAway ? <RouterUnreachable onReload={() => navigate(url)} /> : <RouterAdmin />)}
          {known && kind !== 'ok' && kind && <ErrorPage domain={url} kind={kind} onReload={() => navigate(url)} />}
          {known && kind === 'ok' && <SitePage domain={url} navigate={navigate} />}
          {!known && url !== NEWTAB && url !== ROUTER_HOST && (
            <article className="err-page">
              <h2>{t('web.unknown.title')}</h2>
              <p>{t('web.unknown.body')}</p>
            </article>
          )}
        </div>

        {devtools && (
          <section className="devtools" aria-label={t('dev.title')}>
            <div className="dev-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={devTab === 'net'} onClick={() => setDevTab('net')}>
                {t('dev.net')}
              </button>
              <button type="button" role="tab" aria-selected={devTab === 'console'} onClick={() => setDevTab('console')}>
                {t('dev.console')}
                {logs.some((l) => l.tone === 'error') && <span className="dev-err">●</span>}
              </button>
              <button type="button" className="dev-close" onClick={() => setDevtools(false)} aria-label={t('common.close')}>
                ×
              </button>
            </div>
            {devTab === 'net' ? (
              rows.length === 0 ? (
                <p className="dev-empty">{known ? t('dev.reloadHint') : t('dev.noPage')}</p>
              ) : (
                <table className="dev-table">
                  <thead>
                    <tr>
                      <th scope="col">{t('dev.name')}</th>
                      <th scope="col">{t('dev.proto')}</th>
                      <th scope="col">{t('dev.status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={i} className={`dev-${r.tone}`}>
                        <td>
                          <code>{r.name}</code>
                        </td>
                        <td>
                          <code>{r.proto}</code>
                        </td>
                        <td>
                          <code>{r.status}</code>
                          {r.noteKey && <span className="dev-note">{t(r.noteKey)}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            ) : logs.length === 0 ? (
              <p className="dev-empty">{t('dev.noLogs')}</p>
            ) : (
              <ul className="dev-console">
                {logs.map((l, i) => (
                  <li key={i} className={`con-${l.tone}`}>
                    <code>{t(l.key, l.params)}</code>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
      <div className="browser-status">
        <span>{t('web.statusSim')}</span>
      </div>
    </div>
  );
}
