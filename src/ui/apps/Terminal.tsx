import { useEffect, useRef, useState } from 'react';
import {
  AUTH_NS_IP,
  CAFE_GW,
  CAFE_PC_IP,
  FOCUS_APP,
  GATEWAY,
  HOME_PC_IP,
  HOME_RESOLVER,
  IPS,
  LOOPBACK,
  TARGET,
  authNs,
  dnsBlocked,
  hostsLines,
  hostsOverride,
  isKnownDomain,
  onCafe,
  pingMode,
  probeMode,
  type HostsLine,
  type PingMode,
  type ProbeMode,
} from '../../levels/world';
import { cur } from '../../selectors';
import { useGame } from '../ctx';
import { normalizeUrl } from './Browser';
import { ScissorGhost } from '../art';

export type TermLine =
  | { kind: 'cmd'; text: string }
  | { kind: 'text'; key: string; params?: Record<string, string> }
  | { kind: 'ns'; mode: 'home-nx' | 'home-a' | 'auth' | 'timeout'; domain: string }
  | { kind: 'curl'; mode: ProbeMode; domain: string; path: string; ip: string }
  | { kind: 'ping'; host: string; ip: string; mode: PingMode }
  | { kind: 'ipconfig'; cafe: boolean }
  | { kind: 'hosts'; lines: HostsLine[] };

/** 命令提示符：nslookup / curl -v / help / cls。输出与引擎状态一致。 */
export function Terminal({ lines, setLines }: { lines: TermLine[]; setLines: (f: (l: TermLine[]) => TermLine[]) => void }) {
  const { state, dispatch, t } = useGame();
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const ch = cur(state);
  const c = state.current;

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [lines.length]);

  const run = (raw: string) => {
    const cmd = raw.trim();
    setInput('');
    if (!cmd) return;
    const parts = cmd.split(/\s+/);
    const name = parts[0].toLowerCase();
    const out = (...ls: TermLine[]) => setLines((l) => [...l, { kind: 'cmd', text: cmd }, ...ls]);

    if (name === 'cls' || name === 'clear') return setLines(() => []);
    if (name === 'help' || name === '?') return out({ kind: 'text', key: 'term.help' });
    if (name === 'ping') {
      const arg = parts[1] ? normalizeUrl(parts[1]).split('/')[0] : '';
      if (!arg) return out({ kind: 'text', key: 'term.pingUsage' });
      const host = arg === 'router.home' || arg === 'gateway' ? GATEWAY : arg;
      if (host !== GATEWAY && !isKnownDomain(host)) return out({ kind: 'text', key: 'term.noDomain', params: { domain: host } });
      const mode = pingMode(c, ch, host);
      dispatch({ type: 'PING', host });
      return out({ kind: 'ping', host, ip: host === GATEWAY ? GATEWAY : hostsOverride(c, ch, host) ?? IPS[host], mode });
    }
    if (name === 'ipconfig') {
      const arg = parts[1]?.toLowerCase();
      if (arg === '/flushdns') {
        dispatch({ type: 'FLUSH_DNS' });
        return out({ kind: 'text', key: 'term.flushed' });
      }
      if (arg && arg !== '/all') return out({ kind: 'text', key: 'term.ipconfigUsage' });
      dispatch({ type: 'IPCONFIG' });
      return out({ kind: 'ipconfig', cafe: onCafe(c, ch) });
    }
    if ((name === 'type' || name === 'cat' || name === 'notepad' || name === 'more') && /hosts$/i.test(parts[1] ?? '')) {
      dispatch({ type: 'VIEW_HOSTS' });
      return out({ kind: 'hosts', lines: hostsLines(c, ch) });
    }

    if (name === 'curl') {
      const arg = parts.slice(1).filter((p) => !p.startsWith('-'))[0];
      if (!arg) return out({ kind: 'text', key: 'term.curlUsage' });
      const url = normalizeUrl(arg);
      const [host, ...rest] = url.split('/');
      if (!isKnownDomain(host)) return out({ kind: 'text', key: 'term.noDomain', params: { domain: host } });
      const mode = probeMode(c, ch, host);
      dispatch({ type: 'PROBE', url });
      return out({ kind: 'curl', mode, domain: host, path: rest.length ? `/${rest.join('/')}` : '/', ip: hostsOverride(c, ch, host) ?? IPS[host] });
    }

    if (name !== 'nslookup') return out({ kind: 'text', key: 'term.unknownCmd', params: { cmd: name } });

    const d = parts[1] ? normalizeUrl(parts[1]).split('/')[0] : '';
    if (!d || d === 'newtab') return out({ kind: 'text', key: 'term.usage' });
    if (!isKnownDomain(d)) return out({ kind: 'text', key: 'term.noDomain', params: { domain: d } });

    const server = (parts[2] ?? HOME_RESOLVER).toLowerCase();
    if (server === HOME_RESOLVER || server === 'router.home') {
      if (onCafe(c, ch)) {
        dispatch({ type: 'QUERY', domain: d, server: 'home' });
        return out({ kind: 'ns', mode: 'timeout', domain: d });
      }
      const blocked = dnsBlocked(c, ch, d);
      dispatch({ type: 'QUERY', domain: d, server: 'home' });
      return out({ kind: 'ns', mode: blocked ? 'home-nx' : 'home-a', domain: d });
    }
    if (server === authNs(d)) {
      dispatch({ type: 'QUERY', domain: d, server: 'auth' });
      return out({ kind: 'ns', mode: 'auth', domain: d });
    }
    return out({ kind: 'text', key: 'term.badServer', params: { server, ns: authNs(d) } });
  };

  const target = TARGET[c];
  // 第七天起：同一组常用命令，不按当天的原因挑选
  const late = c === 'hosts' || c === 'portal' || c === 'proxy' || c === 'bandwidth';
  const chips = late
    ? ['help', `nslookup ${target}`, `ping ${target}`, `curl -v ${target}`, 'ipconfig', 'cls']
    : c === 'wifi'
      ? ['help', `ping ${target}`, `ping ${GATEWAY}`, 'cls']
      : ['help', `nslookup ${target}`, `curl -v ${target}`, 'cls'];

  return (
    <div className="term">
      <div className="term-out" role="log" aria-live="polite">
        <p className="term-line muted">{t('term.banner')}</p>
        {lines.map((l, i) => {
          if (l.kind === 'cmd')
            return (
              <p key={i} className="term-line">
                <span className="term-prompt">C:\Users\you&gt;</span> {l.text}
              </p>
            );
          if (l.kind === 'text')
            return (
              <pre key={i} className="term-line">
                {t(l.key, l.params)}
              </pre>
            );
          if (l.kind === 'curl') return <CurlOut key={i} {...l} />;
          if (l.kind === 'ping') return <PingOut key={i} {...l} />;
          if (l.kind === 'ipconfig') return <IpconfigOut key={i} cafe={l.cafe} />;
          if (l.kind === 'hosts') return <HostsOut key={i} lines={l.lines} />;
          if (l.kind === 'ns' && l.mode === 'timeout')
            return (
              <pre key={i} className="term-line">{`DNS request timed out.\n    timeout was 2 seconds.\n${t('term.server')}  UnKnown\nAddress:  ${HOME_RESOLVER}\n\n*** Request to UnKnown timed-out`}</pre>
            );
          const auth = l.mode === 'auth';
          const srv = auth ? authNs(l.domain) : 'router.home';
          const srvIp = auth ? AUTH_NS_IP : HOME_RESOLVER;
          return (
            <pre key={i} className="term-line">
              {`${t('term.server')}  ${srv}\nAddress:  ${srvIp}\n\n`}
              {l.mode === 'home-nx'
                ? t('term.nx', { server: srv, domain: l.domain })
                : `${auth ? '' : t('term.nonAuth') + '\n'}${t('term.name')}    ${l.domain}\nAddress:  ${IPS[l.domain]}`}
            </pre>
          );
        })}
        <div ref={endRef} />
      </div>
      <form
        className="term-in"
        onSubmit={(e) => {
          e.preventDefault();
          run(input);
        }}
      >
        <label htmlFor="term-input" className="term-prompt">
          C:\Users\you&gt;
        </label>
        <input
          id="term-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          autoFocus
          aria-label={t('app.terminal')}
        />
      </form>
      <div className="term-chips" role="group" aria-label={t('term.chips')}>
        <span className="muted small">{t('term.chips')}</span>
        {chips.map((x) => (
          <button key={x} type="button" className="chip-btn" onClick={() => run(x)}>
            {x}
          </button>
        ))}
      </div>
    </div>
  );
}

/** curl -v 的输出：照着真实 curl 的格式，并在末尾用一行中文标出各阶段的结果（只陈述现象）。 */
/** ping 的输出：照着 Windows 的格式；末尾一行中文小结只陈述现象 */
function PingOut({ host, ip, mode }: { host: string; ip: string; mode: PingMode }) {
  const { t } = useGame();
  if (mode === 'unreach' || mode === 'timeout') {
    const name = host === ip ? ip : `${host} [${ip}]`;
    return (
      <div className="term-block">
        <pre className="term-line">{`Pinging ${name} with 32 bytes of data:\nRequest timed out.\nRequest timed out.\nRequest timed out.\nRequest timed out.\n\nPing statistics for ${ip}:\n    Packets: Sent = 4, Received = 0, Lost = 4 (100% loss)`}</pre>
        <p className="term-stage">{t('term.stage.timeout')}</p>
      </div>
    );
  }
  if (mode === 'local')
    return (
      <div className="term-block">
        <pre className="term-line">{`Pinging ${host} [${ip}] with 32 bytes of data:\n${Array.from({ length: 4 }, () => `Reply from ${ip}: bytes=32 time<1ms TTL=128`).join('\n')}\n\nPing statistics for ${ip}:\n    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)`}</pre>
        <p className="term-stage">{t('term.stage.local', { ip })}</p>
      </div>
    );
  if (mode === 'nx')
    return (
      <pre className="term-line">{`Ping request could not find host ${host}. Please check the name and try again.`}</pre>
    );
  const name = host === ip ? ip : `${host} [${ip}]`;
  const ok = (ms: number) => `Reply from ${ip}: bytes=32 time=${ms}ms TTL=64`;
  const lines =
    mode === 'slow'
      ? [ok(612), ok(845), ok(703), ok(920)]
      : mode === 'loss'
      ? [ok(3), 'Request timed out.', ok(412), 'Request timed out.']
      : host === ip
        ? [ok(2), ok(3), ok(2), ok(3)]
        : [ok(18), ok(17), ok(19), ok(18)];
  const stats =
    mode === 'loss'
      ? 'Packets: Sent = 4, Received = 2, Lost = 2 (50% loss)'
      : 'Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)';
  return (
    <div className="term-block">
      <pre className="term-line">{`Pinging ${name} with 32 bytes of data:\n${lines.join('\n')}\n\nPing statistics for ${ip}:\n    ${stats}`}</pre>
      <p className="term-stage">{t(mode === 'loss' ? 'term.stage.loss' : mode === 'slow' ? 'term.stage.slow' : 'term.stage.pingOk')}</p>
    </div>
  );
}

function CurlOut({ mode, domain, path, ip }: { mode: ProbeMode; domain: string; path: string; ip: string }) {
  const { t } = useGame();
  if (mode === 'refused')
    return (
      <div className="term-block">
        <pre className="term-line">{`*   Trying ${ip}:443...\n* connect to ${ip} port 443 failed: Connection refused\ncurl: (7) Failed to connect to ${domain} port 443: Connection refused`}</pre>
        <p className="term-stage">{t('term.stage.refused', { ip })}</p>
      </div>
    );
  if (mode === 'portal')
    return (
      <div className="term-block">
        <pre className="term-line">{`*   Trying ${ip}:443...\n* Connected to ${domain} (${ip}) port 443\n* TLS handshake, Server hello (2)\n* SSL: no alternative certificate subject name matches target host name '${domain}'\n*   subject: CN=portal.pumpkincafe.lan\ncurl: (60) SSL: no alternative certificate subject name matches target host name '${domain}'`}</pre>
        <p className="term-stage">{t('term.stage.portal')}</p>
      </div>
    );
  if (mode === 'nx')
    return (
      <div className="term-block">
        <pre className="term-line">{`* Could not resolve host: ${domain}\ncurl: (6) Could not resolve host: ${domain}`}</pre>
        <p className="term-stage">{t('term.stage.nx')}</p>
      </div>
    );
  if (mode === 'notyet')
    return (
      <div className="term-block">
        <pre className="term-line">{`*   Trying ${ip}:443...\n* Connected to ${domain} (${ip}) port 443\n* TLS handshake, Server hello (2)\n* SSL certificate problem: certificate is not yet valid\ncurl: (60) SSL certificate problem: certificate is not yet valid`}</pre>
        <p className="term-stage">{t('term.stage.notyet')}</p>
      </div>
    );
  const head = `*   Trying ${ip}:443...\n* Connected to ${domain} (${ip}) port 443\n* TLS handshake, Client hello (1):  SNI=${domain}\n`;
  if (mode === 'reset')
    return (
      <div className="term-block">
        <pre className="term-line">{`${head}* Recv failure: Connection reset by peer\ncurl: (35) Recv failure: Connection reset by peer`}</pre>
        <p className="term-stage term-cut">
          <ScissorGhost size={34} />
          {t('term.stage.reset')}
        </p>
      </div>
    );
  return (
    <div className="term-block">
      <pre className="term-line">{`${head}* TLS handshake, Server hello (2)\n* SSL certificate verify ok.\n> GET ${path} HTTP/2\n> Host: ${domain}\n< HTTP/2 200`}</pre>
      <p className="term-stage">{t('term.stage.ok')}</p>
    </div>
  );
}

/** ipconfig：照着 Windows 的格式 */
function IpconfigOut({ cafe }: { cafe: boolean }) {
  const { t } = useGame();
  const ip = cafe ? CAFE_PC_IP : HOME_PC_IP;
  const gw = cafe ? CAFE_GW : GATEWAY;
  const suffix = cafe ? 'pumpkincafe.lan' : 'home';
  return (
    <div className="term-block">
      <pre className="term-line">{`Windows IP Configuration\n\nWireless LAN adapter Wi-Fi:\n\n   Connection-specific DNS Suffix  . : ${suffix}\n   IPv4 Address. . . . . . . . . . . : ${ip}\n   Subnet Mask . . . . . . . . . . . : 255.255.255.0\n   Default Gateway . . . . . . . . . : ${gw}`}</pre>
      <p className="term-stage">{t('term.stage.ipconfig', { ip, gw })}</p>
    </div>
  );
}

/** hosts 文件：注释照着常见软件留下的样子 */
function HostsOut({ lines }: { lines: HostsLine[] }) {
  const { t } = useGame();
  const focus = lines.filter((l) => l.by === 'focus');
  const mom = lines.filter((l) => l.by === 'mom');
  const body = [
    '# Copyright (c) Microsoft Corp.',
    '# This is a sample HOSTS file used by Microsoft TCP/IP for Windows.',
    '#',
    ...(mom.length ? ['# printer', ...mom.map((l) => `${l.ip.padEnd(16)}${l.host}`)] : []),
    ...(focus.length
      ? [`# --- added by ${FOCUS_APP} (exam focus mode) ---`, `# ${t('term.hostsMotto')}`, ...focus.map((l) => `${l.ip.padEnd(16)}${l.host}`), `# --- end ${FOCUS_APP} ---`]
      : []),
  ].join('\n');
  return (
    <div className="term-block">
      <pre className="term-line">{`C:\\Windows\\System32\\drivers\\etc\\hosts\n\n${body}`}</pre>
      <p className="term-stage">{t(focus.some((l) => l.ip === LOOPBACK) ? 'term.stage.hosts' : 'term.stage.hostsClean')}</p>
    </div>
  );
}
