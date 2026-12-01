import { useEffect, useRef, useState } from 'react';
import { CAFE_SSID, FOCUS_APP, HOSTS_FILE, PROXY_ADDR, ROUTER_HOST, SNIFFER, hostsLines, isKnownDomain, onCafe, proxyBroken, systemDate, wifiLossy } from '../levels/world';
import { chatMessages, clockView, cur, ghostShouldOffer, hauntedApps, hintKey, nextStepKey, spookLevel } from '../selectors';
import { useGame } from './ctx';
import { AppIcon, CornerWeb, GhostArt, PumpkinIcon, WallpaperArt } from './art';
import { Browser, NEWTAB, normalizeUrl, pageTitleKey } from './apps/Browser';
import { Chat } from './apps/Chat';
import { Handbook } from './apps/Handbook';
import { Terminal, type TermLine } from './apps/Terminal';
import { Debrief } from './Debrief';
import { Haunt } from './Haunt';
import { sfx } from '../platform';
import { Window, type AppId } from './os/Window';
import { SettingsPanel } from './Settings';
import { announce } from './announce';

const APPS: AppId[] = ['browser', 'terminal', 'chat', 'book'];

/** 引擎通知里，这些在页面上已经有等价显示，不再弹通知。 */
const QUIET = new Set(['notice.logEmpty', 'notice.policyEmpty']);

/** 离开电脑再回来时保留的界面记忆（不是游戏状态，不影响判定）。 */
export const uiMemo = {
  order: [] as AppId[],
  min: [] as AppId[],
  url: NEWTAB,
  term: [] as TermLine[],
  chatSeen: 0,
  warnSeen: 0,
  greeted: false,
  bookSeen: -1,
};

export function resetUiMemo() {
  Object.assign(uiMemo, { order: [], min: [], url: NEWTAB, term: [], chatSeen: 0, warnSeen: 0, greeted: false, bookSeen: -1 });
}

type Menu = null | 'start' | 'settings' | 'reset' | 'time' | 'wifi' | 'net' | 'hosts';

export function Desktop() {
  const { state, dispatch, t } = useGame();
  const ch = cur(state);
  const [order, setOrder] = useState<AppId[]>(uiMemo.order);
  const [min, setMin] = useState<AppId[]>(uiMemo.min);
  const [url, setUrl] = useState(uiMemo.url);
  const [term, setTerm] = useState<TermLine[]>(uiMemo.term);
  const [chatSeen, setChatSeen] = useState(uiMemo.chatSeen);
  const [warnSeen, setWarnSeen] = useState(uiMemo.warnSeen);
  const [menu, setMenu] = useState<Menu>(null);
  // 手册：进入桌面时已有的卡片视为已读，之后新增的弹出提示
  const [bookSeen, setBookSeen] = useState(uiMemo.bookSeen < 0 ? state.handbook.length : uiMemo.bookSeen);
  const [bookFocus, setBookFocus] = useState<string | null>(null);
  const startBtn = useRef<HTMLButtonElement>(null);
  // 窄屏上助手会盖住窗口，默认收起；任务栏的幽灵按钮随时可以打开
  const [assist, setAssist] = useState(
    () => !uiMemo.greeted && (typeof window === 'undefined' || window.matchMedia('(min-width: 861px)').matches),
  );
  const [greet] = useState(!uiMemo.greeted);

  useEffect(() => {
    Object.assign(uiMemo, { order, min, url, term, chatSeen, warnSeen, greeted: true, bookSeen });
  }, [order, min, url, term, chatSeen, warnSeen, bookSeen]);

  const clock = clockView(state);
  const msgs = chatMessages(state);
  const sysDate = systemDate(state.current, ch);
  const sysDateWrong = sysDate.startsWith('2009');
  const lossy = wifiLossy(state.current, ch);
  const cafe = onCafe(state.current, ch);
  const proxyOn = proxyBroken(state.current, ch);
  const hosts = hostsLines(state.current, ch);
  const [resetAsk, setResetAsk] = useState(false);
  const [wipeAsk, setWipeAsk] = useState(false);
  // 改 hosts 需要管理员权限：只是界面上的一次确认，不影响判定与时间
  const [hostsAdmin, setHostsAdmin] = useState(false);
  const ghostLines = ch.hostsWiped ? [] : HOSTS_FILE.filter((l) => ch.hostsRemoved.includes(l.host));
  // 打开这些面板 = 查看了对应的设置（引擎记录观察；没有新信息时不耗时）
  useEffect(() => {
    if (menu === 'net') dispatch({ type: 'VIEW_PROXY' });
    if (menu === 'hosts') dispatch({ type: 'VIEW_HOSTS' });
    if (menu === 'wifi' && cafe) dispatch({ type: 'WIFI_SCAN' });
    setResetAsk(false);
    setWipeAsk(false);
  }, [menu, cafe, dispatch]);
  const visible = order.filter((a) => !min.includes(a));
  const active = visible[visible.length - 1] ?? null;

  // 重来本章后时钟回退，短信记忆同步回退
  useEffect(() => {
    if (clock.warn < warnSeen) setWarnSeen(clock.warn);
  }, [clock.warn, warnSeen]);
  // 聊天窗口在前台时视为已读
  useEffect(() => {
    if (active === 'chat' && chatSeen !== msgs.length) setChatSeen(msgs.length);
  }, [active, msgs.length, chatSeen]);
  // 重来本章时清空终端与浏览器
  const fresh = ch.now === 0 && Object.keys(ch.observed).length === 0;
  useEffect(() => {
    if (fresh) {
      setTerm((l) => (l.length ? [] : l));
      setUrl(NEWTAB);
    }
  }, [fresh]);
  // Esc 关闭菜单，焦点回到“开始”按钮
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenu(null);
        startBtn.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menu]);

  // 下一步建议变化时，在任务栏幽灵按钮上提示；打开气泡即视为已读
  const step = nextStepKey(state);
  // “接下来”不再常驻：玩家点“给我点方向”才显示；下一步变化后又收起来
  const [stepShownFor, setStepShownFor] = useState<string | null>(null);
  const showStep = stepShownFor === step;
  // 卡住了（连续几个动作没进展）或妈妈快回来了：小幽主动探头
  const offer = ghostShouldOffer(state);
  const [offerSeen, setOfferSeen] = useState(false);
  useEffect(() => {
    if (!offer) setOfferSeen(false);
  }, [offer]);
  useEffect(() => {
    if (offer && !offerSeen && !assist) {
      setAssist(true);
      setOfferSeen(true);
    }
  }, [offer, offerSeen, assist]);
  const newStep = !assist && offer && ch.status === 'investigating';
  const spook = spookLevel(state);
  const haunted = hauntedApps(state);
  const [binMsg, setBinMsg] = useState(0);

  const focus = (id: AppId) => {
    // 打开应用时收起助手气泡，免得挡住窗口里的内容（比如开发者工具的请求列表）
    setAssist(false);
    setOrder((o) => [...o.filter((x) => x !== id), id]);
    setMin((m) => m.filter((x) => x !== id));
  };
  const close = (id: AppId) => {
    setOrder((o) => o.filter((x) => x !== id));
    setMin((m) => m.filter((x) => x !== id));
  };
  const minimize = (id: AppId) => setMin((m) => (m.includes(id) ? m : [...m, id]));
  const navigate = (raw: string) => {
    const u = normalizeUrl(raw);
    setUrl(u);
    if (isKnownDomain(u)) dispatch({ type: 'VISIT', domain: u });
    focus('browser');
  };
  const runMenu = (fn: () => void) => {
    setMenu(null);
    fn();
  };

  const title = (id: AppId) => (id === 'browser' ? `${t(pageTitleKey(url))} — ${t('app.browser')}` : t(`app.${id}`));
  const unread = Math.max(0, msgs.length - chatSeen);
  // 音效：新消息、新卡片、妈妈短信（只在开着音效时）
  const sound = state.settings.sound;
  const lastCounts = useRef({ msgs: msgs.length, cards: state.handbook.length, warn: clock.warn });
  useEffect(() => {
    const p = lastCounts.current;
    lastCounts.current = { msgs: msgs.length, cards: state.handbook.length, warn: clock.warn };
    if (!sound) return;
    if (clock.warn > p.warn) sfx('sms');
    else if (state.handbook.length > p.cards) sfx('card');
    else if (msgs.length > p.msgs) sfx('chat');
  }, [msgs.length, state.handbook.length, clock.warn, sound]);
  // 自动收起：只影响通知的显示，不影响游戏状态
  const [chatToastOff, setChatToastOff] = useState(-1);
  const [bookToastOff, setBookToastOff] = useState(-1);
  useEffect(() => {
    if (unread === 0) return;
    const n = msgs.length;
    const id = window.setTimeout(() => setChatToastOff(n), 6000);
    return () => window.clearTimeout(id);
  }, [unread, msgs.length]);
  useEffect(() => {
    const n = state.handbook.length;
    const id = window.setTimeout(() => setBookToastOff(n), 6000);
    return () => window.clearTimeout(id);
  }, [state.handbook.length]);
  const noticeSeq = state.notice?.seq;
  useEffect(() => {
    if (noticeSeq === undefined) return;
    const id = window.setTimeout(() => dispatch({ type: 'DISMISS_NOTICE' }), 6000);
    return () => window.clearTimeout(id);
  }, [noticeSeq, dispatch]);
  const newCards = state.handbook.slice(bookSeen);
  // 读屏播报：每件事只念一句，不把卡片上的按钮文字一起念出来
  const colon = state.settings.locale === 'zh' ? '：' : ': ';
  const said = useRef({ seq: state.notice?.seq ?? -1, warn: clock.warn, cards: state.handbook.length, msgs: msgs.length });
  useEffect(() => {
    const p = said.current;
    said.current = { seq: state.notice?.seq ?? -1, warn: clock.warn, cards: state.handbook.length, msgs: msgs.length };
    if (clock.warn > p.warn) announce(`${t('toast.sms')}${colon}${t(`sms.${state.current}.${clock.warn}`, { n: String(clock.remaining) })}`, true);
    if (state.notice && state.notice.seq !== p.seq && !QUIET.has(state.notice.key))
      announce(`${t('toast.system')}${colon}${t(state.notice.key, state.notice.params)}`);
    if (state.handbook.length > p.cards) announce(t('hb.toast', { title: t(`hb.${state.handbook[state.handbook.length - 1]}.title`) }));
    if (msgs.length > p.msgs && active !== 'chat') {
      const m = msgs[msgs.length - 1];
      announce(`${t('app.chat')} · ${t(`who.${m.who}`)}${colon}${t(m.key)}`);
    }
  });
  useEffect(() => {
    if (active === 'book' && bookSeen !== state.handbook.length) setBookSeen(state.handbook.length);
  }, [active, bookSeen, state.handbook.length]);
  const notice = state.notice && !QUIET.has(state.notice.key) ? state.notice : null;
  const lastMsg = msgs[msgs.length - 1];
  const hint = hintKey(state);

  return (
    <main className={`os spook-${spook} ${notice ? 'has-notice' : ''}`} aria-label={t('os.aria')}>
      <h1 className="sr-only">
        {t(`day.${state.current}.num`)} · {t(`day.${state.current}.title`)}
      </h1>
      <div
        className="os-screen"
        onMouseDown={(e) => {
          // 只有点在菜单外面才关闭菜单（点菜单本身时不能先把它关掉）
          if (menu && !(e.target as HTMLElement).closest('.start-menu')) setMenu(null);
        }}
      >
        <div className="wallpaper" aria-hidden="true">
          <WallpaperArt />
        </div>
        {/* 越接近妈妈到家，天色越暗、蛛网越多；只由时间决定，不提示原因 */}
        <div className="spook-layer" aria-hidden="true">
          <div className="spook-dusk" />
          <CornerWeb className="spook-web web-tl" />
          <CornerWeb className="spook-web web-tr" />
          <CornerWeb className="spook-web web-bl" />
          <span className="spook-peek">
            <GhostArt size={46} />
          </span>
        </div>

        <nav className="icons" aria-label={t('os.icons')}>
          {APPS.map((a) => (
            <button key={a} type="button" className="icon" onClick={() => focus(a)}>
              <span className="icon-img">
                <AppIcon app={a} />
                {a === 'chat' && unread > 0 && <span className="badge">{unread}</span>}
                {a === 'book' && newCards.length > 0 && <span className="badge">{newCards.length}</span>}
              </span>
              <span className="icon-label">{t(`app.${a}`)}</span>
            </button>
          ))}
        </nav>

        <button
          type="button"
          className="icon bin-icon"
          onClick={() => {
            setBinMsg((n) => n + 1);
          }}
        >
          <span className="icon-img" aria-hidden="true">
            🗑
          </span>
          <span className="icon-label">{t('bin.name')}</span>
        </button>
        {binMsg > 0 && (
          <div className="bin-pop" role="status">
            <p className="pop-title">🗑 {t('bin.name')}</p>
            <p>
              <code>{t(`bin.file.${(binMsg - 1) % 3}`)}</code>
            </p>
            <p className="muted small">{t(`bin.note.${(binMsg - 1) % 3}`)}</p>
            <button type="button" className="btn btn-small" onClick={() => setBinMsg(0)}>
              {t('common.close')}
            </button>
          </div>
        )}

        <aside className="sticky" aria-label={t('sticky.title')}>
          <p className="sticky-line">{t('sticky.l1')}</p>
          <button type="button" className="sticky-link" onClick={() => navigate(ROUTER_HOST)}>
            http://{ROUTER_HOST}
          </button>
          <p className="sticky-line small">{t('sticky.l2')}</p>
          <p className="sticky-line small strike">{t('sticky.l3')}</p>
        </aside>

        {order.map((id, i) =>
          min.includes(id) ? null : (
            <Window
              key={id}
              id={id}
              title={title(id)}
              z={i}
              active={active === id}
              onFocus={() => active !== id && focus(id)}
              onMin={() => minimize(id)}
              onClose={() => close(id)}
              haunted={(id === 'browser' && haunted.browser) || (id === 'terminal' && haunted.terminal)}
            >
              {id === 'browser' && <Browser url={url} navigate={navigate} />}
              {id === 'terminal' && <Terminal lines={term} setLines={setTerm} />}
              {id === 'chat' && <Chat open={navigate} />}
              {id === 'book' && <Handbook focusId={bookFocus} />}
            </Window>
          ),
        )}

        {/* 妈妈的短信关系到时间：放在右上角、始终在最上层 */}
        <div className="toasts urgent">
          {clock.warn > warnSeen && (
            <div className="toast sms">
              <p className="toast-title">📱 {t('toast.sms')}</p>
              <p>{t(`sms.${state.current}.${clock.warn}`, { n: String(clock.remaining) })}</p>
              <button type="button" className="btn btn-small" onClick={() => setWarnSeen(clock.warn)}>
                {t('common.ok')}
              </button>
            </div>
          )}
        </div>


        {/* 群聊与手册的提醒：右下角、在窗口下层，不会挡住回复选项；图标上的角标会保留 */}
        <div className={`toasts ${visible.includes('chat') ? 'behind-chat' : ''}`}>
          {unread > 0 && active !== 'chat' && chatToastOff !== msgs.length && lastMsg && (
            <div className="toast chat-toast">
              <p className="toast-title">💬 {t('app.chat')}</p>
              <p>
                <b>
                  {t(`who.${lastMsg.who}`)}
                  {state.settings.locale === 'zh' ? '：' : ': '}
                </b>
                {t(lastMsg.key)}
              </p>
              <div className="row">
                <button type="button" className="btn btn-small btn-green" onClick={() => focus('chat')}>
                  {t('toast.open')}
                </button>
                <button type="button" className="btn btn-small" onClick={() => setChatSeen(msgs.length)} aria-label={t('toast.closeChat')}>
                  {t('common.close')}
                </button>
              </div>
            </div>
          )}
          {newCards.length > 0 && active !== 'book' && bookToastOff !== state.handbook.length && (
            <div className="toast book-toast">
              <p className="toast-title">📖 {t('app.book')}</p>
              <p>{t('hb.toast', { title: t(`hb.${newCards[newCards.length - 1]}.title`) })}</p>
              <div className="row">
                <button
                  type="button"
                  className="btn btn-small btn-purple"
                  onClick={() => {
                    setBookFocus(newCards[newCards.length - 1]);
                    focus('book');
                  }}
                >
                  {t('toast.read')}
                </button>
                <button type="button" className="btn btn-small" onClick={() => setBookSeen(state.handbook.length)} aria-label={t('toast.closeBook')}>
                  {t('common.close')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 管家小幽 */}
        {assist && (
          <div className="assistant" role="dialog" aria-label={t('who.ghost')}>
            <GhostArt size={56} className="float" />
            <div className="assistant-bubble">
              <p className="assistant-name">{t('who.ghost')}</p>
              {greet && ch.now === 0 && <p>{t(`ghost.greet.${state.current}`)}</p>}
              {offer && !showStep && <p>{t(clockView(state).warn > 0 ? 'ghost.offerTime' : 'ghost.offerStuck')}</p>}
              {!offer && !showStep && !(greet && ch.now === 0) && <p>{t('ghost.idle')}</p>}
              {showStep && (
                <p>
                  <b>{t('ghost.step')}</b>
                  {t(step)}
                </p>
              )}
              {hint && <p className="assistant-hint">💡 {t(hint)}</p>}
              <div className="row">
                {!showStep && ch.status === 'investigating' && (
                  <button type="button" className="btn btn-small btn-purple" onClick={() => setStepShownFor(step)}>
                    {t('ghost.direction')}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-small"
                  disabled={ch.hintLevel >= 4 || ch.status !== 'investigating'}
                  onClick={() => dispatch({ type: 'HINT' })}
                >
                  {ch.hintLevel >= 4 ? t('ghost.noMore') : t('ghost.hint', { n: String(ch.hintLevel) })}
                </button>
                <button type="button" className="btn btn-small" onClick={() => setAssist(false)}>
                  {t('common.close')}
                </button>
              </div>
            </div>
          </div>
        )}

        {menu === 'start' && (
          <div className="start-menu" role="menu" aria-label={t('start.button')}>
            <p className="start-user">
              <PumpkinIcon size={28} /> {t('start.user')}
              <span className="start-day">{t(`day.${state.current}.num`)}</span>
            </p>
            <button type="button" role="menuitem" autoFocus onClick={() => setMenu('settings')}>
              ⚙ {t('settings.title')}
            </button>
            {ch.status === 'cleared' && (
              <button type="button" role="menuitem" onClick={() => runMenu(() => dispatch({ type: 'GOTO', scene: 'debrief' }))}>
                📋 {t('start.debrief')}
              </button>
            )}
            <button type="button" role="menuitem" onClick={() => runMenu(() => dispatch({ type: 'GOTO', scene: 'room' }))}>
              🪑 {t('start.leave')}
            </button>
            <button type="button" role="menuitem" onClick={() => setMenu('net')}>
              🌐 {t('start.net')}
            </button>
            <button type="button" role="menuitem" onClick={() => setMenu('hosts')}>
              📝 {t('start.hosts')}
            </button>
            <button type="button" role="menuitem" onClick={() => setMenu('time')}>
              🕒 {t('start.time')}
            </button>
            <button type="button" role="menuitem" onClick={() => setMenu('reset')}>
              ↺ {t('start.reset', { time: clock.start })}
            </button>
            <button type="button" role="menuitem" onClick={() => runMenu(() => dispatch({ type: 'GOTO', scene: 'title' }))}>
              ⏏ {t('start.title')}
            </button>
          </div>
        )}
        {menu === 'reset' && (
          <div className="start-menu" role="alertdialog" aria-label={t('start.reset', { time: clock.start })}>
            <p className="start-user">↺ {t('start.reset', { time: clock.start })}</p>
            <p className="start-confirm">{t('start.resetConfirm', { time: clock.start })}</p>
            <div className="row">
              <button type="button" className="btn btn-small btn-primary" autoFocus onClick={() => runMenu(() => dispatch({ type: 'RESET_CHAPTER' }))}>
                {t('start.resetYes')}
              </button>
              <button type="button" className="btn btn-small" onClick={() => setMenu('start')}>
                {t('common.back')}
              </button>
            </div>
          </div>
        )}
        {menu === 'time' && (
          <div className="start-menu" role="dialog" aria-label={t('start.time')}>
            <p className="start-user">🕒 {t('start.time')}</p>
            <table className="kv">
              <tbody>
                <tr>
                  <th scope="row">{t('time.date')}</th>
                  <td className={sysDateWrong ? 'bad-text' : ''}>{sysDate}</td>
                </tr>
                <tr>
                  <th scope="row">{t('time.time')}</th>
                  <td>{clock.label}</td>
                </tr>
                <tr>
                  <th scope="row">{t('time.auto')}</th>
                  <td>{sysDateWrong ? t('time.autoOff') : t('time.autoOn')}</td>
                </tr>
              </tbody>
            </table>
            <p className="muted small">{t('time.note')}</p>
            <div className="row">
              <button type="button" className="btn btn-small btn-primary" onClick={() => dispatch({ type: 'SYNC_TIME' })}>
                {t('time.sync')}
              </button>
              <button type="button" className="btn btn-small" onClick={() => setMenu('start')}>
                {t('common.back')}
              </button>
            </div>
          </div>
        )}
        {menu === 'wifi' && (
          <div className="start-menu wifi-pop" role="dialog" aria-label={t('wifi.title')}>
            <p className="start-user">📶 {t('wifi.title')}</p>
            {state.current === 'portal' && (
              <div className={`wifi-net ${cafe ? 'on' : ''}`}>
                <span>
                  <b>{CAFE_SSID}</b>
                  <span className="muted small"> · {t('wifi.open')}</span>
                  <span className="wifi-state small">{cafe ? t('wifi.connected') : t('wifi.available')}</span>
                </span>
              </div>
            )}
            {(['2.4', '5'] as const).map((b) => (
              <div key={b} className={`wifi-net ${ch.band === b && !cafe ? 'on' : ''}`}>
                <span>
                  <b>{b === '5' ? 'GhostLink-5G' : 'GhostLink'}</b>
                  <span className="muted small"> · {b}GHz</span>
                  <span className="wifi-state small">
                    {ch.band === b && !cafe ? (b === '2.4' && lossy ? t('wifi.unstable') : t('wifi.connected')) : t('wifi.available')}
                  </span>
                </span>
                {(ch.band !== b || cafe) && (
                  <button type="button" className="btn btn-small" onClick={() => dispatch({ type: 'SET_BAND', band: b })}>
                    {t('wifi.connect')}
                  </button>
                )}
              </div>
            ))}
            <p className="muted small">{t(state.current === 'portal' ? 'wifi.notePortal' : 'wifi.note')}</p>
            <div className="row">
              <button type="button" className="btn btn-small" onClick={() => setMenu(null)}>
                {t('common.close')}
              </button>
            </div>
          </div>
        )}
        {menu === 'net' && (
          <div className="start-menu net-pop" role="dialog" aria-label={t('start.net')}>
            <p className="start-user">🌐 {t('start.net')}</p>
            <table className="kv">
              <tbody>
                <tr>
                  <th scope="row">{t('net.wifi')}</th>
                  <td>{cafe ? CAFE_SSID : ch.band === '5' ? 'GhostLink-5G' : 'GhostLink'}</td>
                </tr>
              </tbody>
            </table>
            <p className="pop-title">{t('net.proxy')}</p>
            <button
              type="button"
              className="switch"
              role="switch"
              aria-checked={proxyOn}
              onClick={() => proxyOn && dispatch({ type: 'SET_PROXY', on: false })}
            >
              <span className="switch-track" aria-hidden="true">
                <span className="switch-thumb" />
              </span>
              <span>{t('net.proxyUse')}</span>
              <span className="switch-state">{proxyOn ? t('common.on') : t('common.off')}</span>
            </button>
            {proxyOn && (
              <table className="kv">
                <tbody>
                  <tr>
                    <th scope="row">{t('net.proxyAddr')}</th>
                    <td>
                      <code>{PROXY_ADDR}</code>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">{t('net.proxyBy')}</th>
                    <td>
                      {SNIFFER} <span className="ghost-proc">👻 {t('net.proxyGone')}</span>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">{t('net.proxyLocal')}</th>
                    <td>✓</td>
                  </tr>
                </tbody>
              </table>
            )}
            <p className="muted small">{t('net.proxyNote')}</p>
            <p className="pop-title">{t('net.reset')}</p>
            {resetAsk ? (
              <div className="row">
                <span className="small">{t('net.resetConfirm')}</span>
                <button type="button" className="btn btn-small" onClick={() => runMenu(() => dispatch({ type: 'NET_RESET' }))}>
                  {t('net.resetYes')}
                </button>
                <button type="button" className="btn btn-small" onClick={() => setResetAsk(false)}>
                  {t('common.back')}
                </button>
              </div>
            ) : (
              <div className="row">
                <button type="button" className="btn btn-small" onClick={() => setResetAsk(true)}>
                  {t('net.resetBtn')}
                </button>
              </div>
            )}
            <div className="row">
              <button type="button" className="btn btn-small" onClick={() => setMenu('start')}>
                {t('common.back')}
              </button>
              <button type="button" className="btn btn-small" onClick={() => setMenu(null)}>
                {t('common.close')}
              </button>
            </div>
          </div>
        )}
        {menu === 'hosts' && (
          <div className="start-menu hosts-pop" role="dialog" aria-label={t('start.hosts')}>
            <p className="start-user">📝 {t('start.hosts')}</p>
            <p className="muted small">
              <code>C:\Windows\System32\drivers\etc\hosts</code>
            </p>
            {!hostsAdmin && hosts.length > 0 && (
              <div className="uac">
                <p className="pop-title">🛡 {t('hosts.uacTitle')}</p>
                <p className="small">{t('hosts.uacBody')}</p>
                <button type="button" className="btn btn-small btn-primary" onClick={() => setHostsAdmin(true)}>
                  {t('hosts.uacYes')}
                </button>
              </div>
            )}
            {hosts.length === 0 ? (
              <p className="muted">{t('hosts.empty')}</p>
            ) : (
              <ul className={`hosts-list ${hostsAdmin ? '' : 'readonly'}`}>
                {hosts.map((l) => (
                  <li key={l.host}>
                    <span className="muted small">{l.by === 'focus' ? `# ${FOCUS_APP}` : `# ${t('hosts.printer')}`}</span>
                    <code>
                      {l.ip} {l.host}
                    </code>
                    {hostsAdmin && (
                      <button type="button" className="btn btn-small" onClick={() => dispatch({ type: 'HOSTS_REMOVE', host: l.host })}>
                        {t('hosts.remove')}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {ghostLines.length > 0 && (
              <ul className="hosts-ghosts" aria-label={t('hosts.removedList')}>
                {ghostLines.map((l) => (
                  <li key={l.host}>
                    <GhostArt size={18} /> <s>{l.ip} {l.host}</s> <span className="muted small">{t('hosts.ghostTrace')}</span>
                  </li>
                ))}
              </ul>
            )}
            {hosts.length > 0 &&
              hostsAdmin &&
              (wipeAsk ? (
                <div className="row">
                  <span className="small">{t('hosts.wipeConfirm')}</span>
                  <button type="button" className="btn btn-small" onClick={() => dispatch({ type: 'HOSTS_WIPE' })}>
                    {t('hosts.wipeYes')}
                  </button>
                  <button type="button" className="btn btn-small" onClick={() => setWipeAsk(false)}>
                    {t('common.back')}
                  </button>
                </div>
              ) : (
                <div className="row">
                  <button type="button" className="btn btn-small" onClick={() => setWipeAsk(true)}>
                    {t('hosts.wipe')}
                  </button>
                </div>
              ))}
            <p className="muted small">{t('hosts.note')}</p>
            <div className="row">
              <button type="button" className="btn btn-small" onClick={() => setMenu('start')}>
                {t('common.back')}
              </button>
              <button type="button" className="btn btn-small" onClick={() => setMenu(null)}>
                {t('common.close')}
              </button>
            </div>
          </div>
        )}
        {menu === 'settings' && (
          <div className="start-menu settings-pop" role="dialog" aria-label={t('settings.title')}>
            <p className="start-user">⚙ {t('settings.title')}</p>
            <SettingsPanel />
            <div className="row">
              <button type="button" className="btn btn-small" onClick={() => setMenu('start')}>
                {t('common.back')}
              </button>
              <button type="button" className="btn btn-small" onClick={() => setMenu(null)}>
                {t('common.close')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 任务栏 */}
      <footer className="taskbar">
        <button
          ref={startBtn}
          type="button"
          className={`start-btn ${menu ? 'on' : ''}`}
          aria-expanded={menu !== null}
          aria-haspopup="menu"
          onClick={() => setMenu(menu ? null : 'start')}
        >
          <PumpkinIcon /> {t('start.button')}
        </button>
        <div className="task-items">
          {order.map((id) => (
            <button
              key={id}
              type="button"
              className={`task-item ${active === id ? 'on' : ''}`}
              aria-pressed={active === id}
              onClick={() => (active === id ? minimize(id) : focus(id))}
            >
              <AppIcon app={id} size={18} /> <span className="task-label">{t(`app.${id}`)}</span>
            </button>
          ))}
        </div>
        {/* 系统通知：放在任务栏里，不盖住任何窗口里的按钮；几秒后自动收起 */}
        <div className="task-notice-wrap">
          {notice && (
            <div className={`task-notice ${notice.tone}`} key={notice.seq} title={t(notice.key, notice.params)}>
              <span className="task-notice-text">
                <span className="sr-only">{t('toast.system')}{state.settings.locale === 'zh' ? '：' : ': '}</span>
                {notice.tone === 'warn' ? '⚠ ' : 'ℹ '}
                {t(notice.key, notice.params)}
              </span>
              <button type="button" className="task-notice-ok" onClick={() => dispatch({ type: 'DISMISS_NOTICE' })}>
                {t('common.ok')}
              </button>
            </div>
          )}
        </div>
        <div className="tray">
          <button
            type="button"
            className={`tray-btn ${assist ? 'on' : ''}`}
            onClick={() => setAssist(!assist)}
            aria-pressed={assist}
            aria-label={newStep ? `${t('who.ghost')} · ${t('ghost.newStep')}` : t('who.ghost')}
            title={t('who.ghost')}
          >
            <GhostArt size={24} />
            {newStep && <span className="tray-dot" aria-hidden="true">!</span>}
          </button>
          <button
            type="button"
            className={`tray-btn ${menu === 'wifi' ? 'on' : ''}`}
            aria-label={t('wifi.title')}
            title={t('wifi.title')}
            aria-expanded={menu === 'wifi'}
            onClick={() => setMenu(menu === 'wifi' ? null : 'wifi')}
          >
            <span className={`wifi-icon ${lossy ? 'weak' : ''}`} aria-hidden="true">
              📶
            </span>
          </button>
          <span className="tray-sim" title={t('web.statusSim')}>
            {t('tray.sim')}
          </span>
          <div className={`tray-clock warn-${clock.warn}`} aria-label={t('clock.aria', { time: clock.label, home: clock.home })}>
            <span className={`clock-date ${sysDateWrong ? 'bad-text' : ''}`}>{sysDate}</span>
            <span className="clock-now">{clock.label}</span>
            <span className="clock-sub">
              {clock.relaxed
                ? t('clock.relaxed')
                : clock.warn > 0
                  ? `⚠ ${t('clock.left', { n: String(clock.remaining) })}`
                  : t('clock.home', { time: clock.home })}
            </span>
          </div>
        </div>
      </footer>

      {state.scene === 'debrief' && <Debrief />}
      <Haunt />
    </main>
  );
}
