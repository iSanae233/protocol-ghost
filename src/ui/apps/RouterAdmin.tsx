import { useEffect, useState } from 'react';
import { CATEGORY, CHAPTER_DATE, EXCEPTION_ID, POLICY_ID, TV_UPDATE_GB, bwSaturated, dnsBlocked } from '../../levels/world';
import { clockView } from '../../selectors';
import { cur, logRows } from '../../selectors';
import { useGame } from '../ctx';
import { GhostArt, GhostHand } from '../art';

type Tab = 'status' | 'log' | 'cat' | 'allow' | 'wifi' | 'traffic' | 'home';

/** 路由器管理页（在浏览器里打开 192.168.1.1）。 */
export function RouterAdmin() {
  const { t } = useGame();
  const [tab, setTab] = useState<Tab>('status');
  const tabs: Tab[] = ['status', 'log', 'cat', 'allow', 'wifi', 'traffic', 'home'];

  return (
    <div className="router">
      <header className="router-head">
        <GhostArt size={40} />
        <div>
          <p className="router-brand">GhostLink R-200</p>
          <p className="router-sub">{t('router.sub')}</p>
        </div>
        <span className="router-auto">{t('router.auto')}</span>
      </header>
      <div className="router-main">
        <nav className="router-nav" aria-label={t('router.sub')}>
          {tabs.map((k) => (
            <button key={k} type="button" aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>
              {t(`router.nav.${k}`)}
            </button>
          ))}
        </nav>
        <div className="router-panel">
          {tab === 'status' && <StatusPanel />}
          {tab === 'log' && <LogPanel />}
          {tab === 'cat' && <CategoryPanel />}
          {tab === 'allow' && <AllowPanel />}
          {tab === 'wifi' && <WifiPanel />}
          {tab === 'traffic' && <TrafficPanel />}
          {tab === 'home' && <HomePanel />}
        </div>
      </div>
      <footer className="router-foot">{t('router.footer')}</footer>
    </div>
  );
}

function StatusPanel() {
  const { state, dispatch, t } = useGame();
  const ch = cur(state);
  const [confirm, setConfirm] = useState(false);
  const clock = clockView(state);
  // 打开运行状态 = 看到了路由器自己的时间（第五天有用）
  useEffect(() => {
    dispatch({ type: 'ROUTER_STATUS' });
  }, [dispatch]);
  const rows: [string, string][] = [
    ['router.status.net', 'router.status.netV'],
    ['router.status.dev', 'router.status.devV'],
    ['router.status.safe', 'router.status.safeV'],
    ['router.status.ghost', 'router.status.ghostV'],
  ];
  return (
    <>
      <h3>{t('router.nav.status')}</h3>
      <table className="kv">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k}>
              <th scope="row">{t(k)}</th>
              <td>{k === 'router.status.safe' && ch.safetyOff ? t('router.status.safeOff') : t(v)}</td>
            </tr>
          ))}
          <tr className={bwSaturated(state.current, ch) ? 'row-block' : ''}>
            <th scope="row">{t('router.status.wan')}</th>
            <td>{bwSaturated(state.current, ch) ? t('router.status.wanBusy') : t('router.status.wanOk')}</td>
          </tr>
          <tr>
            <th scope="row">{t('router.status.time')}</th>
            <td>
              {CHAPTER_DATE[state.current]} {clock.label} · {t('router.status.timeSynced')}
            </td>
          </tr>
        </tbody>
      </table>

      <h4>{t('router.safe.title')}</h4>
      <p className="muted small">{t('router.safe.note')}</p>
      {ch.safetyOff ? (
        <button type="button" className="btn btn-small" onClick={() => dispatch({ type: 'SET_SAFETY', on: true })}>
          {t('router.safe.on')}
        </button>
      ) : confirm ? (
        <div className="row">
          <span className="small">{t('router.safe.confirm')}</span>
          <button
            type="button"
            className="btn btn-small"
            onClick={() => {
              setConfirm(false);
              dispatch({ type: 'SET_SAFETY', on: false });
            }}
          >
            {t('router.safe.yes')}
          </button>
          <button type="button" className="btn btn-small" onClick={() => setConfirm(false)}>
            {t('common.back')}
          </button>
        </div>
      ) : (
        <button type="button" className="btn btn-small" onClick={() => setConfirm(true)}>
          {t('router.safe.off')}
        </button>
      )}

      <h4>{t('router.reboot.title')}</h4>
      <p className="muted small">{t('router.reboot.note')}</p>
      <button type="button" className="btn btn-small" onClick={() => dispatch({ type: 'REBOOT' })}>
        ⏻ {t('router.reboot.btn')}
      </button>
    </>
  );
}

function LogPanel() {
  const { state, dispatch, t } = useGame();
  const rows = logRows(state);
  // 打开“拦截记录”就是读取日志；没有新内容时不消耗时间
  useEffect(() => {
    dispatch({ type: 'VIEW_LOG' });
  }, [dispatch]);

  return (
    <>
      <div className="panel-head">
        <h3>{t('router.nav.log')}</h3>
        <button type="button" className="btn btn-small" onClick={() => dispatch({ type: 'VIEW_LOG' })}>
          ⟳ {t('router.log.refresh')}
        </button>
      </div>
      {rows.length === 0 ? (
        <p className="muted">{t('router.log.empty')}</p>
      ) : (
        <table className="grid">
          <thead>
            <tr>
              <th scope="col">{t('router.log.site')}</th>
              <th scope="col">{t('router.log.result')}</th>
              <th scope="col">{t('router.log.reason')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={`${r.domain}-${r.action}-${i}`} className={r.action === 'block' ? 'row-block' : ''}>
                <td>
                  <code>{r.domain}</code>
                </td>
                <td>
                  {r.action === 'block' ? <GhostHand /> : '✓ '}
                  {t(`router.log.${r.action}`)}
                </td>
                <td>
                  {r.action === 'block'
                    ? t('router.log.reasonBlock', { policy: POLICY_ID, cat: t(`cat.${CATEGORY[r.domain]}`) })
                    : r.action === 'allow-ex'
                      ? t('router.log.reasonAllow', { ex: EXCEPTION_ID })
                      : t('router.log.reasonOk', { cat: t(`cat.${CATEGORY[r.domain]}`) })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

function CategoryPanel() {
  const { state, dispatch, t } = useGame();
  const ch = cur(state);
  useEffect(() => {
    dispatch({ type: 'VIEW_POLICY' });
  }, [dispatch]);
  const domains = [...new Set(ch.lookups.map((l) => l.split(':')[0]))];

  return (
    <>
      <h3>{t('router.nav.cat')}</h3>
      <p className="muted small">{t('router.cat.note')}</p>
      {domains.length === 0 ? (
        <p className="muted">{t('router.cat.empty')}</p>
      ) : (
        <table className="grid">
          <thead>
            <tr>
              <th scope="col">{t('router.log.site')}</th>
              <th scope="col">{t('router.cat.cat')}</th>
              <th scope="col">{t('router.cat.act')}</th>
            </tr>
          </thead>
          <tbody>
            {domains.map((d) => {
              const blocked = dnsBlocked(state.current, ch, d);
              const ex = ch.exceptions.includes(d);
              return (
                <tr key={d} className={blocked ? 'row-block' : ''}>
                  <td>
                    <code>{d}</code>
                  </td>
                  <td>{t(`cat.${CATEGORY[d]}`)}</td>
                  <td>
                    {blocked
                      ? `${t('router.cat.block')} · ${POLICY_ID} · ${t('router.cat.scope', { scope: '*.gamewiki.test' })}`
                      : ex
                        ? t('router.cat.allowed', { ex: EXCEPTION_ID })
                        : t('router.cat.allow')}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </>
  );
}

function AllowPanel() {
  const { state, dispatch, t } = useGame();
  const ch = cur(state);
  const [d, setD] = useState('');
  const submit = () => {
    const v = d.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '');
    if (!v) return;
    dispatch({ type: 'ADD_EXCEPTION', domain: v });
  };

  return (
    <>
      <h3>{t('router.nav.allow')}</h3>
      <p>{t('router.allow.note')}</p>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label className="sr-only" htmlFor="allow-input">
          {t('router.log.site')}
        </label>
        <input
          id="allow-input"
          className="text-input"
          value={d}
          onChange={(e) => setD(e.target.value)}
          placeholder={t('router.allow.placeholder')}
          aria-describedby="allow-help"
          autoComplete="off"
          spellCheck={false}
        />
        <button type="submit" className="btn btn-blue" disabled={!d.trim()}>
          {t('router.allow.add')}
        </button>
      </form>
      <p id="allow-help" className="muted small">
        {t('router.allow.help')}
      </p>
      <h4>{t('router.allow.list')}</h4>
      {ch.exceptions.length === 0 ? (
        <p className="muted">{t('router.allow.none')}</p>
      ) : (
        <ul>
          {ch.exceptions.map((x) => (
            <li key={x}>
              <code>{x}</code> · {EXCEPTION_ID}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** 无线：信道扫描。第四天能看到 2.4GHz 上的非 Wi-Fi 干扰 */
function WifiPanel() {
  const { state, dispatch, t } = useGame();
  const ch = cur(state);
  useEffect(() => {
    dispatch({ type: 'WIFI_SCAN' });
  }, [dispatch]);
  const noisy = state.current === 'wifi' && !ch.microwaveOff;
  return (
    <>
      <h3>{t('router.nav.wifi')}</h3>
      <table className="grid">
        <thead>
          <tr>
            <th scope="col">{t('router.wifi.net')}</th>
            <th scope="col">{t('router.wifi.channel')}</th>
            <th scope="col">{t('router.wifi.devices')}</th>
            <th scope="col">{t('router.wifi.noise')}</th>
          </tr>
        </thead>
        <tbody>
          <tr className={noisy ? 'row-block' : ''}>
            <td>
              <code>GhostLink</code> · 2.4GHz
            </td>
            <td>6</td>
            <td>{ch.band === '2.4' ? t('router.wifi.myPc') : '—'}</td>
            <td>{noisy ? t('router.wifi.noisy') : t('router.wifi.quiet')}</td>
          </tr>
          <tr>
            <td>
              <code>GhostLink-5G</code> · 5GHz
            </td>
            <td>36</td>
            <td>{ch.band === '5' ? t('router.wifi.myPc') : '—'}</td>
            <td>{t('router.wifi.quiet')}</td>
          </tr>
        </tbody>
      </table>
      <p className="muted small">{t('router.wifi.note')}</p>
    </>
  );
}

/** 智能家居：第四天管家小幽一直开着厨房微波炉 */
function HomePanel() {
  const { state, dispatch, t } = useGame();
  const ch = cur(state);
  const running = state.current === 'wifi' && !ch.microwaveOff;
  return (
    <>
      <h3>{t('router.nav.home')}</h3>
      <table className="kv">
        <tbody>
          <tr>
            <th scope="row">{t('router.home.microwave')}</th>
            <td>{running ? t('router.home.mwRunning') : t('router.home.idle')}</td>
          </tr>
          <tr>
            <th scope="row">{t('router.home.light')}</th>
            <td>{t('router.home.lightV')}</td>
          </tr>
          <tr>
            <th scope="row">{t('router.home.fridge')}</th>
            <td>{t('router.home.fridgeV')}</td>
          </tr>
        </tbody>
      </table>
      {running && (
        <button type="button" className="btn btn-small" onClick={() => dispatch({ type: 'MICROWAVE_OFF' })}>
          {t('router.home.stop')}
        </button>
      )}
    </>
  );
}

/** 设备与流量：第十天客厅电视在下载 80GB 的游戏更新 */
function TrafficPanel() {
  const { state, dispatch, t } = useGame();
  const ch = cur(state);
  useEffect(() => {
    dispatch({ type: 'VIEW_TRAFFIC' });
  }, [dispatch]);
  const busy = state.current === 'bandwidth';
  const downloading = busy && !ch.tvPaused;
  const rows: { name: string; rate: string; note: string; hot?: boolean }[] = [
    { name: t('router.traffic.pc'), rate: '0.3 Mbps', note: t('router.traffic.pcNote') },
    {
      name: t('router.traffic.tv'),
      rate: downloading ? '96.4 Mbps' : '0.1 Mbps',
      note: downloading
        ? t('router.traffic.tvDl', { gb: String(TV_UPDATE_GB) })
        : busy
          ? t('router.traffic.tvPaused')
          : t('router.traffic.idle'),
      hot: downloading && !ch.qosOn,
    },
    { name: t('router.traffic.phone'), rate: '—', note: t('router.traffic.offline') },
    { name: t('router.traffic.lamps'), rate: '0.01 Mbps', note: t('router.traffic.lampsNote') },
  ];
  return (
    <>
      <h3>{t('router.nav.traffic')}</h3>
      <p className="muted small">{t('router.traffic.note')}</p>
      <table className="grid">
        <thead>
          <tr>
            <th scope="col">{t('router.traffic.dev')}</th>
            <th scope="col">{t('router.traffic.rate')}</th>
            <th scope="col">{t('router.traffic.doing')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className={r.hot ? 'row-block' : ''}>
              <td>{r.name}</td>
              <td>
                <code>{r.rate}</code>
              </td>
              <td>{r.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {downloading && (
        <button type="button" className="btn btn-small" onClick={() => dispatch({ type: 'PAUSE_TV' })}>
          ⏸ {t('router.traffic.pause')}
        </button>
      )}
      <h4>{t('router.qos.title')}</h4>
      <p className="muted small">{t('router.qos.note')}</p>
      <button
        type="button"
        className="switch"
        role="switch"
        aria-checked={ch.qosOn}
        onClick={() => dispatch({ type: 'SET_QOS', on: !ch.qosOn })}
      >
        <span className="switch-track" aria-hidden="true">
          <span className="switch-thumb" />
        </span>
        <span>{t('router.qos.label')}</span>
        <span className="switch-state">{ch.qosOn ? t('common.on') : t('common.off')}</span>
      </button>
    </>
  );
}
