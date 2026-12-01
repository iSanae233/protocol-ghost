import { useState } from 'react';
import type { PageKind } from '../../levels/world';
import { CAFE_SSID, bwSaturated, onCafe, wifiLossy } from '../../levels/world';
import { cur, pageBroken } from '../../selectors';
import { useGame } from '../ctx';
import { Cobweb, GhostArt, PumpkinIcon } from '../art';

type Nav = (u: string) => void;

function Link({ to, navigate }: { to: string; navigate: Nav }) {
  return (
    <button type="button" className="site-link" onClick={() => navigate(to)}>
      {to}
    </button>
  );
}

/** 模拟网站的页面内容。能否打开由引擎状态决定，这里只负责画出来。 */
export function SitePage({ domain, navigate }: { domain: string; navigate: Nav }) {
  const { state, dispatch, t } = useGame();
  const ch = cur(state);
  const c = state.current;

  switch (domain) {
    case 'gamewiki.test': {
      const broken = pageBroken(state, domain).length > 0;
      return (
        <article className="site">
          <header className="site-head wiki-head">
            <PumpkinIcon size={34} />
            <div>
              <p className="site-brand">GameWiki</p>
              <h2>{t('site.wiki.title')}</h2>
            </div>
          </header>
          <div className="site-body">
            {broken ? (
              <div className="img-broken" role="img" aria-label={t('site.wiki.imgBroken')}>
                <GhostArt size={40} className="peek-ghost-sm" /> {t('site.wiki.imgBroken')}
              </div>
            ) : (
              <div className="hero-img" role="img" aria-label={t('site.wiki.heroAlt')}>
                <PumpkinIcon size={64} />
                <span>{t('site.wiki.heroAlt')}</span>
              </div>
            )}
            <h3>{t('site.wiki.h1')}</h3>
            <p>{t('site.wiki.p1')}</p>
            <h3>{t('site.wiki.h2')}</h3>
            <p>{t('site.wiki.p2')}</p>
            <p>
              {t('site.wiki.signup')} <Link to="community.test" navigate={navigate} />
            </p>
            <p>
              {t('site.wiki.lobby')} <Link to="event.test" navigate={navigate} />
            </p>
            <h3>{t('site.wiki.h3')}</h3>
            {broken ? (
              <p className="load-fail">⚠ {t('site.wiki.buildFail')}</p>
            ) : (
              <ul>
                <li>{t('site.wiki.li1')}</li>
                <li>{t('site.wiki.li2')}</li>
                <li>{t('site.wiki.li3')}</li>
              </ul>
            )}
          </div>
          <footer className="site-foot">
            {t('site.wiki.foot')} <Link to="status.community.test" navigate={navigate} />
          </footer>
        </article>
      );
    }

    case 'm.community.test':
      return (
        <article className="site">
          <header className="site-head com-head">
            <span className="big-emoji" aria-hidden="true">🦇</span>
            <div>
              <p className="site-brand">{t('site.com.brand')}</p>
              <h2>{t('site.com.mtitle')}</h2>
            </div>
          </header>
          <div className="site-body">
            {c === 'phish' ? (
              <div className="skin-card">
                <p className="muted small">{t('site.com.loggedAs')}</p>
                {ch.phished && !ch.pwChanged && (
                  <div className="callout warn">
                    <p>⚠ {t('site.com.alert')}</p>
                    <button type="button" className="btn btn-small btn-primary" onClick={() => dispatch({ type: 'CHANGE_PASSWORD' })}>
                      {t('site.com.changePw')}
                    </button>
                  </div>
                )}
                {ch.pwChanged && <p className="tag good">{t('site.com.pwDone')}</p>}
                <h3>{t('site.com.skinTitle')}</h3>
                <p>{t('site.com.skinP')}</p>
                {ch.verified ? (
                  <p className="big-ok">🎃 {t('site.com.skinOk')}</p>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={() => dispatch({ type: 'CLAIM' })}>
                    {t('site.com.skinBtn')}
                  </button>
                )}
              </div>
            ) : ch.loggedIn || (c !== 'tls' && state.cleared.includes('tls')) ? (
              <div className="login-ok">
                <p className="big-ok">✅ {t('site.com.signed')}</p>
                <p>{t('site.com.signedP')}</p>
              </div>
            ) : (
              <form
                className="login"
                onSubmit={(e) => {
                  e.preventDefault();
                  dispatch({ type: 'LOGIN' });
                }}
              >
                <h3>{t('site.com.login')}</h3>
                <label>
                  {t('site.com.user')}
                  <input className="text-input" value="pumpkin_me" readOnly />
                </label>
                <label>
                  {t('site.com.pass')}
                  <input className="text-input" type="password" value="••••••••" readOnly />
                </label>
                <p className="muted small">{t('site.com.saved')}</p>
                <button type="submit" className="btn btn-blue" disabled={c !== 'tls'}>
                  {t('site.com.loginBtn')}
                </button>
                {c !== 'tls' && <p className="muted small">{t('site.com.notToday')}</p>}
              </form>
            )}
          </div>
        </article>
      );

    case 'status.community.test':
      return (
        <article className="site">
          <header className="site-head status-head">
            <h2>{t('site.status.title')}</h2>
          </header>
          <div className="site-body">
            <table className="kv">
              <tbody>
                <tr>
                  <th scope="row">community.test</th>
                  <td>🟢 {t('site.status.up')}</td>
                </tr>
                <tr>
                  <th scope="row">m.community.test</th>
                  <td>🟢 {t('site.status.up')}</td>
                </tr>
              </tbody>
            </table>
            <h3>{t('site.status.notice')}</h3>
            <p>{t('site.status.p1')}</p>
            <p>
              {t('site.status.p2')} <Link to="m.community.test" navigate={navigate} />
            </p>
            <p className="muted small">{t('site.status.p3')}</p>
          </div>
        </article>
      );

    case 'event.test': {
      const open = c === 'combined';
      return (
        <article className="site">
          <header className="site-head event-head">
            <PumpkinIcon size={34} />
            <div>
              <p className="site-brand">Trick or Treat</p>
              <h2>{t('site.event.title')}</h2>
            </div>
          </header>
          <div className="site-body">
            {c === 'clock' ? (
              <div className="room-card">
                <p className="room-name">{t('site.event.checkin')}</p>
                <p className="muted">{t('site.event.checkinP')}</p>
                {ch.verified ? (
                  <p className="big-ok">🍬 {t('site.event.checkinOk')}</p>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={() => dispatch({ type: 'CLAIM' })}>
                    {t('site.event.checkinBtn')}
                  </button>
                )}
              </div>
            ) : open ? (
              <div className="room-card">
                <p className="room-name">{t('site.event.room')}</p>
                <p className="muted">{t('site.event.members')}</p>
                {ch.verified ? (
                  <p className="big-ok">🎉 {t('site.event.joined')}</p>
                ) : (
                  <span className="web-wrap">
                    <button type="button" className="btn btn-primary" onClick={() => dispatch({ type: 'JOIN' })}>
                      {t('site.event.join')}
                    </button>
                    {/* 点过没反应之后，按钮上才出现蛛网 */}
                    {ch.observed['console.join'] && !ch.eventLoad?.script && <Cobweb className="btn-web" />}
                  </span>
                )}
              </div>
            ) : (
              <p>{t('site.event.closed')}</p>
            )}
            <p className="muted small">{t('site.event.tip')}</p>
          </div>
        </article>
      );
    }

    case 'img.gamewiki.test':
      return (
        <article className="site">
          <div className="site-body">
            <h2>Index of /</h2>
            <p className="muted">{t('site.img.p')}</p>
            <ul>
              <li>
                <code>hero.png</code>
              </li>
              <li>
                <code>build.json</code>
              </li>
            </ul>
          </div>
        </article>
      );

    case 'voice.event.test': {
      const lossy = c === 'wifi' && wifiLossy(c, ch);
      const udp = c === 'portal' && onCafe(c, ch);
      const lag = c === 'bandwidth' && bwSaturated(c, ch);
      const bad = lossy || udp || lag;
      const canMatch = c === 'wifi' || c === 'portal' || c === 'bandwidth';
      const mode = c === 'portal' ? 'train' : c === 'bandwidth' ? 'final' : 'fight';
      return (
        <article className="site">
          <header className={`site-head event-head voice-${mode}`}>
            <span className="big-emoji" aria-hidden="true">{mode === 'train' ? '🎯' : mode === 'final' ? '🏆' : '🎧'}</span>
            <div>
              <p className="site-brand">Trick or Treat · Voice</p>
              <h2>{t(mode === 'fight' ? 'site.voice.title' : `site.voice.${mode}.title`)}</h2>
            </div>
          </header>
          <div className="site-body">
            <div className="room-card">
              <p className="room-name">{t(mode === 'fight' ? 'site.event.room' : `site.voice.${mode}.room`)}</p>
              <p className="muted">{t(mode === 'fight' ? 'site.voice.members' : `site.voice.${mode}.members`)}</p>
              <div className={`quality ${bad ? 'bad' : 'good'}`}>
                <span className="quality-bars" aria-hidden="true">
                  {[1, 2, 3, 4].map((i) => (
                    <span key={i} className={(lossy && i > 2) || (lag && i > 1) || udp ? 'off' : ''} />
                  ))}
                </span>
                {udp ? t('site.voice.udp') : lag ? t('site.voice.lag') : lossy ? t('site.voice.bad') : t('site.voice.good')}
              </div>
              {canMatch &&
                (ch.verified ? (
                  <p className="big-ok">⚔ {t(mode === 'fight' ? 'site.voice.started' : `site.voice.${mode}.started`)}</p>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={() => dispatch({ type: 'START_MATCH' })}>
                    {t(mode === 'fight' ? 'site.voice.start' : `site.voice.${mode}.start`)}
                  </button>
                ))}
            </div>
          </div>
        </article>
      );
    }

    case 'm.cornmunity.test':
      // 仿冒网站：外观几乎一样，但浏览器不会替它填密码
      return (
        <article className="site">
          <header className="site-head com-head">
            <span className="big-emoji" aria-hidden="true">🦇</span>
            <div>
              <p className="site-brand">{t('site.com.brand')}</p>
              <h2>{t('site.fake.title')}</h2>
            </div>
          </header>
          <div className="site-body">
            {ch.phished ? (
              <p className="callout warn">{t('site.fake.failed')}</p>
            ) : (
              <form
                className="login"
                onSubmit={(e) => {
                  e.preventDefault();
                  dispatch({ type: 'FAKE_LOGIN' });
                }}
              >
                <h3>{t('site.fake.login')}</h3>
                <label>
                  {t('site.com.user')}
                  <input className="text-input" placeholder={t('site.fake.userPh')} readOnly />
                </label>
                <label>
                  {t('site.com.pass')}
                  <input className="text-input" type="password" placeholder={t('site.fake.passPh')} readOnly />
                </label>
                <p className="muted small">{t('site.fake.noSaved')}</p>
                <button type="submit" className="btn btn-blue">
                  {t('site.fake.btn')}
                </button>
              </form>
            )}
            <p className="muted small">{t('site.fake.foot')}</p>
          </div>
        </article>
      );

    case 'clips.test':
      return (
        <article className="site">
          <header className="site-head clips-head">
            <span className="big-emoji" aria-hidden="true">🎬</span>
            <div>
              <p className="site-brand">PumpkinClips</p>
              <h2>{t('site.clips.title')}</h2>
            </div>
          </header>
          <div className="site-body">
            <div className="room-card">
              <div className="clip-thumb" role="img" aria-label={t('site.clips.thumb')}>
                <PumpkinIcon size={48} />
                <span>▶ 02:14</span>
              </div>
              <p className="room-name">{t('site.clips.name')}</p>
              <p className="muted small">{t('site.clips.by')}</p>
              {c === 'proxy' &&
                (ch.verified ? (
                  <p className="big-ok">❤ {t('site.clips.liked')}</p>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={() => dispatch({ type: 'CLAIM' })}>
                    ♡ {t('site.clips.like')}
                  </button>
                ))}
            </div>
          </div>
        </article>
      );

    case 'weather.test':
      return (
        <article className="site">
          <header className="site-head weather-head">
            <span className="big-emoji" aria-hidden="true">☀️</span>
            <h2>{t('site.weather.title')}</h2>
          </header>
          <div className="site-body">
            <p className="weather-temp">{c === 'combined' ? '26°C' : c === 'tls' ? '24°C' : '23°C'}</p>
            <p>{t('site.weather.p')}</p>
          </div>
        </article>
      );

    case 'campusnews.test':
      return (
        <article className="site">
          <header className="site-head news-head">
            <h2>{t('site.news.title')}</h2>
          </header>
          <div className="site-body">
            <h3>{t('site.news.h')}</h3>
            <p>{t('site.news.p')}</p>
          </div>
        </article>
      );

    case 'recipes.test':
      return (
        <article className="site">
          <header className="site-head recipe-head">
            <span className="big-emoji" aria-hidden="true">🍲</span>
            <h2>{t('site.recipes.title')}</h2>
          </header>
          <div className="site-body">
            <h3>{t('site.recipes.h')}</h3>
            <p>{t('site.recipes.p')}</p>
          </div>
        </article>
      );

    default:
      return null;
  }
}

/** 浏览器的错误页：文字照搬常见浏览器，不额外解释原因。 */
/** 第八天：楼下咖啡馆开放 Wi-Fi 的登录页（所有网站都被引到这里） */
function PortalPage() {
  const { state, dispatch, t } = useGame();
  const ch = cur(state);
  return (
    <article className="site portal-page">
      <header className="site-head portal-head">
        <span className="big-emoji" aria-hidden="true">☕</span>
        <div>
          <p className="site-brand">{CAFE_SSID}</p>
          <h2>{t('site.portal.title')}</h2>
        </div>
      </header>
      <div className="site-body">
        <p>{t('site.portal.p1')}</p>
        <p className="portal-special">🎃 {t('site.portal.special')}</p>
        <p className="muted small">{t('site.portal.terms')}</p>
        <form
          className="login"
          onSubmit={(e) => {
            e.preventDefault();
            dispatch({ type: 'PORTAL_LOGIN' });
          }}
        >
          <label>
            {t('site.portal.phone')}
            <input className="text-input" placeholder="••• •••• ••••" readOnly disabled={ch.portalLogin} />
          </label>
          <button type="submit" className="btn btn-blue" disabled={ch.portalLogin}>
            {t('site.portal.btn')}
          </button>
        </form>
        <p className="muted small">{t('site.portal.foot')}</p>
      </div>
    </article>
  );
}

/** 第八天：在咖啡馆网络里打开 192.168.1.1（家里路由器不在这张网里） */
export function RouterUnreachable({ onReload }: { onReload: () => void }) {
  const { t } = useGame();
  return (
    <article className="err-page">
      <h2>{t('web.err.title')}</h2>
      <p>{t('web.err.timeout', { domain: '192.168.1.1' })}</p>
      <p className="err-code">ERR_CONNECTION_TIMED_OUT</p>
      <div className="row">
        <button type="button" className="btn btn-blue" onClick={onReload}>
          {t('web.reload')}
        </button>
      </div>
    </article>
  );
}

export function ErrorPage({ domain, kind, onReload }: { domain: string; kind: Exclude<PageKind, 'ok'>; onReload: () => void }) {
  const { t } = useGame();
  if (kind === 'certdate') return <CertError domain={domain} />;
  if (kind === 'portal') return <PortalPage />;
  return (
    <article className="err-page">
      <div className="err-icon" aria-hidden="true">
        <svg width="72" height="72" viewBox="0 0 72 72">
          <path d="M14 6h30l14 14v46H14z" fill="#f1f1f4" stroke="#8a8794" strokeWidth="3" />
          <path d="M44 6v14h14" fill="none" stroke="#8a8794" strokeWidth="3" />
          <circle cx="28" cy="38" r="3" fill="#8a8794" />
          <circle cx="44" cy="38" r="3" fill="#8a8794" />
          <path d="M28 52q8-6 16 0" stroke="#8a8794" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
        <span className="err-peek">
          <GhostArt size={44} />
        </span>
      </div>
      <h2>{t('web.err.title')}</h2>
      <p>{t(`web.err.${kind === 'nxdomain' ? 'nx' : kind}`, { domain })}</p>
      <p className="muted">{t('web.err.try')}</p>
      <ul className="muted">
        <li>{t(kind === 'proxy' ? 'web.err.proxyTry1' : 'web.err.try1')}</li>
        <li>{t(kind === 'proxy' ? 'web.err.proxyTry2' : 'web.err.try2')}</li>
      </ul>
      <p className="err-code">
        {
          {
            nxdomain: 'DNS_PROBE_FINISHED_NXDOMAIN',
            reset: 'ERR_CONNECTION_RESET',
            refused: 'ERR_CONNECTION_REFUSED',
            proxy: 'ERR_PROXY_CONNECTION_FAILED',
          }[kind]
        }
      </p>
      <div className="row">
        <button type="button" className="btn btn-blue" onClick={onReload}>
          {t('web.reload')}
        </button>
      </div>
    </article>
  );
}

/** 第五天：证书日期错误的拦截页（文字照搬常见浏览器）。“高级”里可以强行继续，但这是不安全的。 */
function CertError({ domain }: { domain: string }) {
  const { dispatch, t } = useGame();
  const [adv, setAdv] = useState(false);
  return (
    <article className="err-page cert-err">
      <div className="err-icon" aria-hidden="true">
        <svg width="72" height="72" viewBox="0 0 72 72">
          <path d="M36 6l26 46H10z" fill="#fde7e4" stroke="#c4372c" strokeWidth="3" strokeLinejoin="round" />
          <path d="M36 24v14" stroke="#c4372c" strokeWidth="4" strokeLinecap="round" />
          <circle cx="36" cy="45" r="2.6" fill="#c4372c" />
        </svg>
        <span className="err-peek">
          <GhostArt size={44} />
        </span>
      </div>
      <h2>{t('web.cert.title')}</h2>
      <p>{t('web.cert.body', { domain })}</p>
      <p className="err-code">NET::ERR_CERT_DATE_INVALID</p>
      <div className="row">
        <button type="button" className="btn btn-blue" onClick={() => setAdv(!adv)} aria-expanded={adv}>
          {t('web.cert.advanced')}
        </button>
      </div>
      {adv && (
        <div className="cert-adv">
          <p>{t('web.cert.advBody', { domain })}</p>
          <button type="button" className="link-danger" onClick={() => dispatch({ type: 'CERT_BYPASS', domain })}>
            {t('web.cert.proceed', { domain })}
          </button>
        </div>
      )}
    </article>
  );
}
