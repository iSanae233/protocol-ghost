/* 原创内联 SVG。装饰一律 aria-hidden，含义由相邻的文字或按钮承担。 */

const INK = '#2b2333';

export function GhostArt({ size = 64, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path
        d="M10 58V28C10 14 20 6 32 6s22 8 22 22v30l-7-6-7 6-8-6-8 6-7-6z"
        fill="#fffdf8"
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <ellipse cx="24" cy="28" rx="3.5" ry="5" fill={INK} />
      <ellipse cx="40" cy="28" rx="3.5" ry="5" fill={INK} />
      <path d="M27 40q5 4 10 0" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <circle cx="18" cy="37" r="3.5" fill="#ffb3a0" opacity=".8" />
      <circle cx="46" cy="37" r="3.5" fill="#ffb3a0" opacity=".8" />
    </svg>
  );
}

function Pumpkin({ x, y, s = 1, face = false }: { x: number; y: number; s?: number; face?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-4" y="-34" width="8" height="12" rx="3" fill="#5b8c3a" />
      <ellipse cx="0" cy="0" rx="34" ry="26" fill="#ff8c1a" />
      <ellipse cx="-14" cy="0" rx="14" ry="25" fill="#ff9d33" />
      <ellipse cx="14" cy="0" rx="14" ry="25" fill="#f07d10" />
      <ellipse cx="0" cy="0" rx="10" ry="26" fill="#ff9426" />
      {face && (
        <g fill={INK}>
          <path d="M-18 -6l8-8 6 8z" />
          <path d="M18 -6l-8-8-6 8z" />
          <path d="M-16 8q16 12 32 0l-6 2-4-4-6 4-6-4-4 4z" />
        </g>
      )}
    </g>
  );
}

function Bat({ x, y, s = 1, color = '#4a3c63' }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0 0c-6-8-16-10-24-6 6 2 8 6 8 10-4-2-8-2-12 0 6 2 10 6 12 10 4-6 10-8 16-8 6 0 12 2 16 8 2-4 6-8 12-10-4-2-8-2-12 0 0-4 2-8 8-10-8-4-18-2-24 6z"
      fill={color}
    />
  );
}

function Candy({ x, y, c }: { x: number; y: number; c: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-14 0l-6-6v12zM14 0l6-6v12z" fill={c} />
      <ellipse cx="0" cy="0" rx="12" ry="8" fill={c} />
      <path d="M-6 -6q6 6 0 12M2 -7q6 7 0 14" stroke="#fff" strokeWidth="2" fill="none" opacity=".7" />
    </g>
  );
}

/* ---------------- 房间（白天） ---------------- */

export function RoomArt() {
  return (
    <svg className="scene-art" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="r-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#86cdfb" />
          <stop offset="1" stopColor="#dff3ff" />
        </linearGradient>
        <linearGradient id="r-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff6e6" />
          <stop offset="1" stopColor="#fbe8c8" />
        </linearGradient>
      </defs>

      {/* 墙与地板 */}
      <rect width="1600" height="720" fill="url(#r-wall)" />
      <rect y="580" width="1600" height="140" fill="#f4dcb4" />
      <rect y="574" width="1600" height="10" fill="#e3c28f" />
      <rect y="720" width="1600" height="180" fill="#d29c62" />
      <g stroke="#bb8650" strokeWidth="3">
        <line x1="0" y1="770" x2="1600" y2="770" />
        <line x1="0" y1="830" x2="1600" y2="830" />
        <line x1="400" y1="720" x2="380" y2="770" />
        <line x1="1100" y1="770" x2="1080" y2="830" />
        <line x1="700" y1="830" x2="690" y2="900" />
      </g>
      <ellipse cx="930" cy="830" rx="430" ry="56" fill="#9a80cf" opacity=".5" />

      {/* 窗户与窗外 */}
      <rect x="110" y="110" width="440" height="350" rx="10" fill="#ffffff" />
      <rect x="130" y="130" width="400" height="310" fill="url(#r-sky)" />
      <circle cx="458" cy="196" r="40" fill="#ffd65a" />
      <circle cx="458" cy="196" r="56" fill="#ffd65a" opacity=".25" />
      <g fill="#ffffff">
        <circle cx="228" cy="214" r="24" />
        <circle cx="260" cy="202" r="30" />
        <circle cx="294" cy="216" r="22" />
        <rect x="206" y="212" width="112" height="26" rx="13" />
      </g>
      <path d="M300 440 L372 372 L444 440Z" fill="#b5553a" />
      <rect x="318" y="410" width="108" height="30" fill="#f2e2c4" />
      <g fill="#8a5a3b">
        <rect x="172" y="430" width="12" height="20" />
        <rect x="256" y="440" width="12" height="10" />
        <rect x="482" y="430" width="12" height="20" />
      </g>
      <circle cx="178" cy="400" r="50" fill="#f39a3c" />
      <circle cx="262" cy="420" r="38" fill="#e8762b" />
      <circle cx="488" cy="402" r="52" fill="#f5b041" />
      <rect x="326" y="130" width="8" height="310" fill="#ffffff" />
      <rect x="130" y="281" width="400" height="8" fill="#ffffff" />
      <rect x="95" y="455" width="470" height="18" rx="4" fill="#ead3ab" />
      {/* 窗上的幽灵贴纸 */}
      <g transform="translate(170 150) scale(.7)" opacity=".92">
        <path d="M10 58V28C10 14 20 6 32 6s22 8 22 22v30l-7-6-7 6-8-6-8 6-7-6z" fill="#fff" />
        <circle cx="25" cy="28" r="3.5" fill={INK} />
        <circle cx="39" cy="28" r="3.5" fill={INK} />
      </g>

      {/* 窗帘与杆 */}
      <rect x="60" y="82" width="540" height="10" rx="5" fill="#7a5a3a" />
      <path d="M66 92h78v410q-38-18-78 0z" fill="#a58bdb" />
      <path d="M516 92h78v410q-40-18-78 0z" fill="#a58bdb" />
      <g stroke="#8c71c6" strokeWidth="4" opacity=".6">
        <line x1="90" y1="96" x2="90" y2="490" />
        <line x1="118" y1="96" x2="118" y2="490" />
        <line x1="540" y1="96" x2="540" y2="490" />
        <line x1="570" y1="96" x2="570" y2="490" />
      </g>

      {/* 蝙蝠彩带 */}
      <path d="M80 100 Q330 176 580 100" fill="none" stroke="#6b5a86" strokeWidth="3" />
      <Bat x={160} y={128} s={0.9} />
      <Bat x={250} y={146} s={0.9} color="#ff8c1a" />
      <Bat x={340} y={150} s={0.9} />
      <Bat x={430} y={142} s={0.9} color="#ff8c1a" />
      <Bat x={510} y={124} s={0.9} />

      {/* 窗台南瓜 */}
      <Pumpkin x={478} y={430} s={0.75} face />

      {/* 墙上海报 */}
      <g transform="translate(650 120)">
        <rect width="200" height="260" rx="6" fill="#3a2e55" />
        <rect x="10" y="10" width="180" height="240" rx="4" fill="#4a3c6d" />
        <circle cx="140" cy="62" r="26" fill="#ffe7a3" />
        <circle cx="152" cy="54" r="22" fill="#4a3c6d" />
        <rect x="92" y="120" width="16" height="96" rx="6" fill="#6b4fa0" />
        <path d="M100 210l-26 30M100 210l26 30" stroke="#6b4fa0" strokeWidth="12" strokeLinecap="round" />
        <path d="M70 140l30 10 30-10" stroke="#6b4fa0" strokeWidth="12" strokeLinecap="round" fill="none" />
        <path d="M138 128l26-60" stroke="#dfe6ee" strokeWidth="6" strokeLinecap="round" />
        <Pumpkin x={100} y={112} s={0.7} face />
        <g fill="#ffe7a3">
          <circle cx="36" cy="40" r="3" />
          <circle cx="60" cy="74" r="2" />
          <circle cx="34" cy="120" r="2.5" />
        </g>
      </g>

      {/* 墙上置物架、书与路由器 */}
      <rect x="980" y="300" width="360" height="14" rx="3" fill="#a8743f" />
      <path d="M1000 314v24l20-24zM1300 314v24l20-24z" fill="#8f6233" />
      <rect x="1200" y="232" width="22" height="68" fill="#4c9be8" />
      <rect x="1224" y="242" width="18" height="58" fill="#ff8c1a" />
      <rect x="1244" y="226" width="24" height="74" fill="#6b4fa0" />
      <rect x="1272" y="248" width="20" height="52" fill="#5aa469" transform="rotate(8 1282 274)" />
      <g>
        <path d="M1026 256L1012 206M1134 256l14-50" stroke="#2f2840" strokeWidth="7" strokeLinecap="round" />
        <rect x="1004" y="254" width="152" height="46" rx="10" fill="#3b3350" />
        <rect x="1004" y="290" width="152" height="10" rx="4" fill="#2f2840" />
        <circle className="led" cx="1040" cy="276" r="6" fill="#3fe0a0" />
        <circle className="led led2" cx="1066" cy="276" r="6" fill="#3fe0a0" />
        <circle className="led led3" cx="1092" cy="276" r="6" fill="#3fe0a0" />
        <circle cx="1118" cy="276" r="6" fill="#ff9a2e" />
      </g>
      <g transform="translate(1158 206)">
        <g className="float">
        <g transform="scale(.75)">
          <path d="M10 58V28C10 14 20 6 32 6s22 8 22 22v30l-7-6-7 6-8-6-8 6-7-6z" fill="#fffdf8" stroke={INK} strokeWidth="3" />
          <circle cx="25" cy="28" r="3.5" fill={INK} />
          <circle cx="39" cy="28" r="3.5" fill={INK} />
          <path d="M27 40q5 4 10 0" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        </g>
        </g>
      </g>

      {/* 墙上蛛网角饰 */}
      <g transform="translate(1600 0) scale(-1 1)" stroke="#d8cde6" strokeWidth="2" fill="none" opacity=".9">
        <path d="M0 0L150 90M0 0L110 130M0 0L60 160M0 0L160 40" />
        <path d="M30 0q-2 26-30 30M70 0q-2 58-70 62M110 0q-4 92-110 98" />
      </g>

      {/* 书桌 */}
      <rect x="600" y="520" width="780" height="26" rx="6" fill="#c58b52" />
      <rect x="620" y="546" width="24" height="190" fill="#a8743f" />
      <rect x="1336" y="546" width="24" height="190" fill="#a8743f" />
      <rect x="1180" y="546" width="156" height="112" fill="#b97f48" />
      <rect x="1240" y="596" width="36" height="8" rx="4" fill="#8f6233" />

      {/* 显示器（屏幕里是桌面壁纸） */}
      <rect x="760" y="268" width="360" height="232" rx="14" fill="#ece5d4" stroke="#bcb197" strokeWidth="4" />
      <rect x="780" y="286" width="320" height="186" rx="6" fill="url(#r-sky)" />
      <path d="M780 430q80-40 160 0t160-10v52H780z" fill="#8fca62" />
      <Pumpkin x={1040} y={440} s={0.35} />
      <Pumpkin x={880} y={446} s={0.28} />
      <g fill="#ffffff" opacity=".9">
        <rect x="796" y="300" width="22" height="18" rx="4" />
        <rect x="796" y="328" width="22" height="18" rx="4" />
        <rect x="796" y="356" width="22" height="18" rx="4" />
      </g>
      <rect x="780" y="458" width="320" height="14" fill="#6b4fa0" opacity=".85" />
      <rect x="918" y="500" width="44" height="22" fill="#d8cfbb" />
      <rect x="880" y="514" width="120" height="8" rx="4" fill="#cfc5ae" />

      {/* 手机（立在支架上） */}
      <g>
        <rect x="676" y="436" width="50" height="84" rx="9" fill="#2b2333" />
        <rect x="681" y="444" width="40" height="64" rx="4" fill="#7ad0ff" />
        <rect x="686" y="452" width="30" height="8" rx="3" fill="#ffffff" opacity=".9" />
        <rect x="686" y="466" width="22" height="8" rx="3" fill="#7ad18f" />
        <circle cx="720" cy="446" r="7" fill="#ff5a4f" />
      </g>

      {/* 马克杯与糖果碗 */}
      <g transform="translate(1124 470)">
        <rect width="40" height="48" rx="6" fill="#ffffff" stroke="#e2d6c0" strokeWidth="3" />
        <path d="M40 12q16 0 16 14t-16 12" stroke="#e2d6c0" strokeWidth="6" fill="none" />
        <path d="M10 16q10 8 20 0" stroke="#ff8c1a" strokeWidth="3" fill="none" />
      </g>
      <g>
        <Candy x={1236} y={474} c="#ff5a8a" />
        <Candy x={1268} y={468} c="#ffd34d" />
        <Candy x={1292} y={478} c="#7ad18f" />
        <path d="M1210 480h110q-8 40-55 40t-55-40z" fill="#6b4fa0" />
        <path d="M1210 480h110" stroke="#4e3a7a" strokeWidth="6" strokeLinecap="round" />
      </g>

      {/* 电竞椅 */}
      <g>
        <rect x="852" y="560" width="180" height="210" rx="34" fill="#6b4fa0" />
        <rect x="910" y="572" width="64" height="186" rx="20" fill="#ff8c1a" />
        <rect x="830" y="730" width="224" height="42" rx="18" fill="#57408a" />
        <rect x="934" y="772" width="16" height="60" fill="#3b3350" />
        <path d="M870 852h144" stroke="#3b3350" strokeWidth="12" strokeLinecap="round" />
      </g>

      {/* 地上的南瓜 */}
      <Pumpkin x={1460} y={800} s={1.3} face />
      <Pumpkin x={1380} y={830} s={0.8} />

      {/* 阳光 */}
      <polygon points="130,440 530,440 860,900 300,900" fill="#fff6cf" opacity=".32" />
    </svg>
  );
}

/* ---------------- 玄关 ---------------- */

export function DoorArt({ variant }: { variant: 'open' | 'closed' | 'caught' | 'dusk' }) {
  const open = variant !== 'closed';
  return (
    <svg className="scene-art" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="d-out" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={variant === 'dusk' ? '#4e3a7a' : '#9fd8ff'} />
          <stop offset="1" stopColor={variant === 'dusk' ? '#ff9d5c' : '#fff2c8'} />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="#fbead0" />
      <rect y="740" width="1600" height="160" fill="#e7d3b3" />
      <g stroke="#d5bd97" strokeWidth="3">
        <line x1="0" y1="800" x2="1600" y2="800" />
        {[200, 500, 800, 1100, 1400].map((x) => (
          <line key={x} x1={x} y1="740" x2={x - 60} y2="900" />
        ))}
      </g>
      <rect y="730" width="1600" height="12" fill="#d9b98b" />

      {/* 门框 */}
      <rect x="580" y="110" width="440" height="640" rx="8" fill="#e4cfa9" />
      {open ? (
        <>
          <rect x="610" y="140" width="380" height="600" fill="url(#d-out)" />
          {variant !== 'dusk' && <circle cx="900" cy="250" r="44" fill="#ffd65a" />}
          <rect x="692" y="600" width="16" height="90" fill="#8a5a3b" />
          <rect x="922" y="620" width="16" height="70" fill="#8a5a3b" />
          <circle cx="700" cy="580" r="62" fill="#f39a3c" />
          <circle cx="930" cy="604" r="50" fill="#e8762b" />
          <path d="M610 690q90-30 190 0t190 0v50H610z" fill="#9fd37a" />
          <rect x="610" y="690" width="380" height="50" fill="#c9b48e" />
          {/* 打开的门板 */}
          <path d="M610 140l-70 -20v640l70 -20z" fill="#9a6640" />
          <circle cx="556" cy="440" r="7" fill="#e9c46a" />
          {/* 地上的光与人影 */}
          <polygon points="610,740 990,740 1180,900 420,900" fill="#fff4c4" opacity=".55" />
          <path
            d="M800 740c-10 0-16 10-14 22l-30 90c-4 14 6 30 22 30h44c16 0 26-16 22-30l-30-90c2-12-4-22-14-22z"
            fill="#6b5a86"
            opacity=".22"
          />
          {variant === 'dusk' && <circle cx="900" cy="230" r="34" fill="#ffe7a3" opacity=".9" />}
          <MomFigure pose={variant === 'caught' ? 'hips' : variant === 'dusk' ? 'home' : 'wave'} x={800} y={738} s={0.92} />
          {variant === 'caught' && (
            <g transform="translate(980 640)">
              <path d="M0 30h90l-10 90H10z" fill="#f2e6cc" stroke="#cbb68e" strokeWidth="3" />
              <path d="M20 30q25-40 50 0" stroke="#cbb68e" strokeWidth="5" fill="none" />
              <rect x="56" y="-30" width="12" height="70" rx="5" fill="#7cc35a" transform="rotate(14 62 5)" />
              <rect x="57" y="20" width="10" height="20" fill="#f4f4ea" transform="rotate(14 62 30)" />
              <circle cx="30" cy="34" r="14" fill="#ff8c1a" />
            </g>
          )}
        </>
      ) : (
        <>
          <rect x="610" y="140" width="380" height="600" fill="#9a6640" />
          <rect x="650" y="190" width="300" height="230" rx="8" fill="#8a5a38" />
          <rect x="650" y="460" width="300" height="230" rx="8" fill="#8a5a38" />
          <circle cx="950" cy="450" r="9" fill="#e9c46a" />
          {/* 门上的万圣节花环 */}
          <g transform="translate(800 300)">
            <circle r="62" fill="none" stroke="#ff8c1a" strokeWidth="20" />
            <circle r="62" fill="none" stroke="#6b4fa0" strokeWidth="6" strokeDasharray="10 16" />
            <Bat x={0} y={-62} s={0.8} />
            <path d="M-12 56l12 18 12-18z" fill="#6b4fa0" />
          </g>
        </>
      )}

      {/* 衣帽架 */}
      <rect x="300" y="200" width="200" height="16" rx="6" fill="#a8743f" />
      {[330, 400, 470].map((x) => (
        <rect key={x} x={x - 4} y="214" width="8" height="24" rx="3" fill="#7a5a3a" />
      ))}
      <path d="M330 238q-20 120 0 220h30q14-110-30-220z" fill="#ff9d33" />
      <g fill="#6b4fa0">
        <rect x="320" y="290" width="40" height="12" />
        <rect x="320" y="340" width="40" height="12" />
        <rect x="320" y="390" width="40" height="12" />
      </g>
      <path d="M470 238l-30 150h70z" fill="#4c9be8" />

      {/* 鞋柜 */}
      <rect x="1100" y="560" width="300" height="170" rx="8" fill="#c58b52" />
      <rect x="1116" y="580" width="268" height="62" rx="4" fill="#b97f48" />
      <rect x="1116" y="652" width="268" height="62" rx="4" fill="#b97f48" />
      <path d="M1140 560q20-30 60-12l10 12zM1240 560q20-30 60-12l10 12z" fill="#3b3350" />
      {variant === 'dusk' ? (
        <g className="dusk-ghosts">
          {(['dns', 'tls', 'combined', 'wifi', 'clock', 'phish', 'hosts', 'portal', 'proxy', 'bandwidth'] as const).map((k, i) => (
            <g key={k} transform={`translate(${1116 + (i % 5) * 56} ${i < 5 ? 504 : 430})`}>
              <DayGhost kind={k} size={62} />
            </g>
          ))}
        </g>
      ) : (
        <Pumpkin x={1330} y={530} s={0.8} face />
      )}

      {/* 门口地垫与南瓜 */}
      <rect x="640" y="760" width="320" height="40" rx="8" fill="#ff8c1a" opacity=".85" />
      <Pumpkin x={470} y={720} s={1.1} face />
      <Pumpkin x={1060} y={730} s={0.7} />

      {/* 墙角蛛网 */}
      <g stroke="#d8cde6" strokeWidth="2" fill="none" opacity=".9">
        <path d="M0 0L150 90M0 0L110 130M0 0L60 160M0 0L160 40" />
        <path d="M30 0q-2 26-30 30M70 0q-2 58-70 62M110 0q-4 92-110 98" />
      </g>
    </svg>
  );
}

/* ---------------- 桌面壁纸 ---------------- */

export function WallpaperArt() {
  return (
    <svg className="wallpaper-art" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <circle cx="1360" cy="150" r="70" fill="#ffe27a" />
      <circle cx="1360" cy="150" r="104" fill="#ffe27a" opacity=".25" />
      <g fill="#ffffff" opacity=".95">
        <g transform="translate(360 150)">
          <circle cx="0" cy="20" r="30" />
          <circle cx="38" cy="6" r="38" />
          <circle cx="80" cy="22" r="28" />
          <rect x="-20" y="20" width="120" height="32" rx="16" />
        </g>
        <g transform="translate(920 90) scale(.7)">
          <circle cx="0" cy="20" r="30" />
          <circle cx="38" cy="6" r="38" />
          <circle cx="80" cy="22" r="28" />
          <rect x="-20" y="20" width="120" height="32" rx="16" />
        </g>
      </g>
      <Bat x={700} y={200} s={1.1} />
      <Bat x={780} y={240} s={0.8} color="#6b4fa0" />
      <Bat x={1120} y={300} s={0.9} />

      {/* 远山上的可爱小屋 */}
      <path d="M0 640q300-140 620-60t600-40 380 20V900H0z" fill="#b6dd8a" />
      <g transform="translate(1110 470)">
        <rect x="0" y="40" width="120" height="90" fill="#8e6cc9" />
        <path d="M-14 44L60 -16l74 60z" fill="#5b4a8a" />
        <rect x="76" y="-10" width="18" height="34" fill="#5b4a8a" />
        <rect x="20" y="64" width="26" height="26" rx="3" fill="#ffd65a" />
        <rect x="74" y="64" width="26" height="26" rx="3" fill="#ffd65a" />
        <rect x="48" y="96" width="24" height="34" rx="10" fill="#3b3350" />
      </g>
      <path d="M0 740q260-110 560-40t620-30 420 50V900H0z" fill="#8fca62" />
      <path d="M0 820q400-70 800-20t800-10V900H0z" fill="#79b955" />

      <Pumpkin x={240} y={760} s={1.4} face />
      <Pumpkin x={340} y={790} s={0.9} />
      <Pumpkin x={1450} y={780} s={1.2} face />
      <Pumpkin x={1340} y={810} s={0.8} />
      <Pumpkin x={760} y={800} s={0.7} />

      <g transform="translate(520 360)">
        <g className="float">
        <path
          d="M10 58V28C10 14 20 6 32 6s22 8 22 22v30l-7-6-7 6-8-6-8 6-7-6z"
          fill="#fffdf8"
          stroke={INK}
          strokeWidth="3"
          opacity=".95"
        />
        <circle cx="25" cy="28" r="3.5" fill={INK} />
        <circle cx="39" cy="28" r="3.5" fill={INK} />
        </g>
      </g>
    </svg>
  );
}

/* ---------------- 应用图标 ---------------- */

export function AppIcon({ app, size = 44 }: { app: 'browser' | 'terminal' | 'chat' | 'book'; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      {app === 'browser' && (
        <>
          <circle cx="24" cy="24" r="19" fill="#4aa3ff" stroke={INK} strokeWidth="2.5" />
          <path d="M5 24h38M24 5c-8 10-8 28 0 38M24 5c8 10 8 28 0 38" stroke="#fff" strokeWidth="2.5" fill="none" />
          <g transform="translate(35 35) scale(.32)">
            <rect x="-4" y="-34" width="8" height="12" rx="3" fill="#5b8c3a" />
            <ellipse rx="34" ry="26" fill="#ff8c1a" stroke={INK} strokeWidth="6" />
          </g>
        </>
      )}
      {app === 'terminal' && (
        <>
          <rect x="4" y="7" width="40" height="34" rx="6" fill="#2b2333" stroke={INK} strokeWidth="2.5" />
          <rect x="4" y="7" width="40" height="8" rx="4" fill="#6b4fa0" />
          <path d="M11 22l7 5-7 5" stroke="#7af0b4" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M22 33h12" stroke="#7af0b4" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {app === 'book' && (
        <>
          <path d="M6 8q9-4 18 2v32q-9-6-18-2z" fill="#a58bdb" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M42 8q-9-4-18 2v32q9-6 18-2z" fill="#c9b6ef" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M11 24V17a4 4 0 0 1 8 0v7l-2-2-2 2-2-2z" fill="#fff" stroke={INK} strokeWidth="1.5" />
          <circle cx="13.5" cy="18" r="1" fill={INK} />
          <circle cx="16.5" cy="18" r="1" fill={INK} />
        </>
      )}
      {app === 'chat' && (
        <>
          <path d="M6 10a6 6 0 0 1 6-6h24a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6H20l-9 8v-8a6 6 0 0 1-5-6z" fill="#7ad18f" stroke={INK} strokeWidth="2.5" />
          <circle cx="16" cy="19" r="2.6" fill={INK} />
          <circle cx="24" cy="19" r="2.6" fill={INK} />
          <circle cx="32" cy="19" r="2.6" fill={INK} />
        </>
      )}
    </svg>
  );
}

export function PumpkinIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-40 -40 80 80" aria-hidden="true">
      <Pumpkin x={0} y={6} s={1} face />
    </svg>
  );
}

/* ---------------- 闹鬼效果用的小图 ---------------- */

/** 从记录里伸出来的半透明幽灵手（拦截记录的“已拦截”行） */
export function GhostHand({ size = 22 }: { size?: number }) {
  return (
    <svg className="ghost-hand" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <path
        d="M9 30V17c0-1.5 2.5-1.5 2.5 0v-6c0-1.6 2.6-1.6 2.6 0V9c0-1.6 2.6-1.6 2.6 0v2c0-1.6 2.6-1.6 2.6 0v6l1.6-2.2c1-1.3 3 0 2.2 1.4L19 26v4z"
        fill="#e9e2f7"
        stroke="#6b4fa0"
        strokeWidth="1.6"
        strokeLinejoin="round"
        opacity=".9"
      />
    </svg>
  );
}

/** 剪断连接的剪刀幽灵（curl 输出里连接被重置的那一行） */
export function ScissorGhost({ size = 40 }: { size?: number }) {
  return (
    <svg className="scissor-ghost" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M6 44V22C6 12 13 6 22 6s16 6 16 16v22l-5-4-5 4-6-4-6 4-5-4z" fill="#fffdf8" stroke="#2b2333" strokeWidth="2.4" opacity=".92" />
      <circle cx="17" cy="21" r="2.4" fill="#2b2333" />
      <circle cx="27" cy="21" r="2.4" fill="#2b2333" />
      <g transform="translate(30 26) rotate(-20)">
        <circle cx="0" cy="10" r="3.2" fill="none" stroke="#ff8c1a" strokeWidth="2" />
        <circle cx="8" cy="10" r="3.2" fill="none" stroke="#ff8c1a" strokeWidth="2" />
        <path d="M2 7L12 -6M6 7L-4 -6" stroke="#c9c3d4" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** 盖在按钮上的蛛网（第三天：按钮点了没反应之后） */
export function Cobweb({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 50" preserveAspectRatio="none" aria-hidden="true">
      <g fill="none" stroke="#d8cde6" strokeWidth="1.2" opacity=".95">
        <path d="M0 0L60 25L120 0M0 50L60 25L120 50M0 25H120M60 0V50" />
        <path d="M30 12q30 6 60 0M30 38q30-6 60 0M18 6q42 10 84 0M18 44q42-10 84 0" />
        <path d="M44 18q16 4 32 0M44 32q16-4 32 0" />
      </g>
    </svg>
  );
}

/** 屋角的蛛网：从左上角放射出去，用 CSS 翻转放到其他角 */
export function CornerWeb({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <g fill="none" stroke="#efe6f7" strokeWidth="1.1" strokeLinecap="round">
        <path d="M0 0L100 18M0 0L78 62M0 0L40 96M0 0L10 100M0 0L100 0" opacity=".9" />
        <path d="M22 4q4 8 0 0M24 4q2 9-6 10q-6 5-12 4q-5 2-6 8" />
        <path d="M48 9q-2 14-14 22q-12 10-24 12q-8 4-10 14" />
        <path d="M74 13q-6 22-24 34q-16 14-34 20q-8 6-16 22" />
        <path d="M97 18q-10 28-34 46q-20 18-46 26" opacity=".7" />
      </g>
      <g fill="#2b2333">
        <path d="M60 52v10" stroke="#2b2333" strokeWidth=".8" />
        <circle cx="60" cy="64" r="3.2" />
        <path d="M57 63l-4-2M57 65l-4 2M63 63l4-2M63 65l4 2" stroke="#2b2333" strokeWidth=".8" />
      </g>
    </svg>
  );
}

/** 全屏飘过的幽灵剪影 */
export function GhostSilhouette() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M10 58V28C10 14 20 6 32 6s22 8 22 22v30l-7-6-7 6-8-6-8 6-7-6z" fill="rgba(255,255,255,.85)" />
      <ellipse cx="24" cy="28" rx="3.5" ry="5" fill="#2b2333" />
      <ellipse cx="40" cy="28" rx="3.5" ry="5" fill="#2b2333" />
      <ellipse cx="32" cy="42" rx="4" ry="3" fill="#2b2333" />
    </svg>
  );
}

/* ---------------- 妈妈 ---------------- */

/** 妈妈：出门时挥手（wave），回家撞见时双手叉腰、挑眉（hips），傍晚到家时提着包微笑（home） */
export function MomFigure({ pose, x = 800, y = 740, s = 1 }: { pose: 'wave' | 'hips' | 'home'; x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} className="mom-figure">
      {/* 腿与鞋 */}
      <rect x="-30" y="-118" width="22" height="112" rx="8" fill="#3b3350" />
      <rect x="8" y="-118" width="22" height="112" rx="8" fill="#3b3350" />
      <ellipse cx="-22" cy="-4" rx="20" ry="9" fill={INK} />
      <ellipse cx="22" cy="-4" rx="20" ry="9" fill={INK} />
      {/* 风衣 */}
      <path d="M-58 -320q58-22 116 0l24 210q-82 22-164 0z" fill="#d9874f" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M0 -318v206" stroke="#b86c3a" strokeWidth="4" />
      <rect x="-70" y="-214" width="140" height="16" rx="5" fill="#8a4f2a" />
      <rect x="-10" y="-218" width="20" height="24" rx="3" fill="#e9c46a" stroke={INK} strokeWidth="2" />
      <circle cx="-14" cy="-270" r="4" fill="#8a4f2a" />
      <circle cx="-14" cy="-160" r="4" fill="#8a4f2a" />
      {/* 围巾：橙紫条纹 */}
      <path d="M-40 -326q40 22 80 0l-6 22q-34 16-68 0z" fill="#ff8c1a" stroke={INK} strokeWidth="3" />
      <path d="M14 -312l12 58h-22z" fill="#6b4fa0" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {/* 手臂 */}
      {pose === 'wave' && (
        <>
          <path d="M-56 -300q-26 80-14 150" stroke="#d9874f" strokeWidth="26" strokeLinecap="round" fill="none" />
          <circle cx="-70" cy="-146" r="13" fill="#f5cfae" stroke={INK} strokeWidth="3" />
          {/* 托特包 */}
          <path d="M-104 -150h56l8 74h-72z" fill="#6b4fa0" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M-90 -150q14-30 28 0" stroke={INK} strokeWidth="3" fill="none" />
          <path d="M56 -300q46-40 56-104" stroke="#d9874f" strokeWidth="26" strokeLinecap="round" fill="none" />
          <circle cx="112" cy="-410" r="14" fill="#f5cfae" stroke={INK} strokeWidth="3" />
          <g stroke="#e9c46a" strokeWidth="3" fill="none">
            <circle cx="124" cy="-388" r="7" />
            <path d="M128 -382l8 14" />
          </g>
        </>
      )}
      {pose === 'hips' && (
        <>
          <path d="M-56 -300q-46 50-14 96" stroke="#d9874f" strokeWidth="26" strokeLinecap="round" fill="none" />
          <path d="M56 -300q46 50 14 96" stroke="#d9874f" strokeWidth="26" strokeLinecap="round" fill="none" />
          <circle cx="-66" cy="-206" r="13" fill="#f5cfae" stroke={INK} strokeWidth="3" />
          <circle cx="66" cy="-206" r="13" fill="#f5cfae" stroke={INK} strokeWidth="3" />
        </>
      )}
      {pose === 'home' && (
        <>
          <path d="M-56 -300q-20 80-10 150" stroke="#d9874f" strokeWidth="26" strokeLinecap="round" fill="none" />
          <circle cx="-66" cy="-146" r="13" fill="#f5cfae" stroke={INK} strokeWidth="3" />
          <path d="M56 -300q20 80 10 150" stroke="#d9874f" strokeWidth="26" strokeLinecap="round" fill="none" />
          <circle cx="66" cy="-146" r="13" fill="#f5cfae" stroke={INK} strokeWidth="3" />
          {/* 一袋万圣节糖果 */}
          <path d="M44 -146h52l-6 64h-40z" fill="#fff4c4" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <circle cx="62" cy="-150" r="8" fill="#ff8c1a" />
          <circle cx="78" cy="-152" r="7" fill="#6b4fa0" />
        </>
      )}
      {/* 脖子与头 */}
      <rect x="-10" y="-344" width="20" height="22" fill="#f5cfae" />
      <circle cx="0" cy="-384" r="44" fill="#f5cfae" stroke={INK} strokeWidth="4" />
      {/* 头发：短发 + 发髻 */}
      <path d="M-46 -380q-4-58 46-60q50 2 46 60q-8-30-30-36q-24 16-62 36z" fill="#4a2f2a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="0" cy="-436" r="16" fill="#4a2f2a" stroke={INK} strokeWidth="3" />
      {/* 五官 */}
      {pose === 'hips' ? (
        <>
          <path d="M-26 -398l14 4M12 -398l16-8" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <circle cx="-17" cy="-382" r="4.5" fill={INK} />
          <circle cx="17" cy="-382" r="4.5" fill={INK} />
          <path d="M-12 -356q14 4 26-6" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M-24 -384q7-8 14 0M10 -384q7-8 14 0" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M-14 -360q14 12 28 0" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      )}
      <circle cx="-28" cy="-366" r="7" fill="#ffb3a0" opacity=".7" />
      <circle cx="28" cy="-366" r="7" fill="#ffb3a0" opacity=".7" />
    </g>
  );
}

/* ---------------- 六天的六只幽灵 ---------------- */

export type GhostKind = 'dns' | 'tls' | 'combined' | 'wifi' | 'clock' | 'phish' | 'hosts' | 'portal' | 'proxy' | 'bandwidth';

/** 每一天“作怪”的幽灵各有造型；只在复盘和结局（原因已揭晓之后）出现 */
export function DayGhost({ kind, size = 64, className }: { kind: GhostKind; size?: number; className?: string }) {
  const body = {
    dns: '#fffdf8',
    tls: '#f3f0f7',
    combined: '#efe8fb',
    wifi: '#e8f4ff',
    clock: '#fff6e0',
    phish: '#eef8ee',
    hosts: '#fff0f0',
    portal: '#f7efe4',
    proxy: '#eef3f8',
    bandwidth: '#f2f7e8',
  }[kind];
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      {kind === 'phish' && <path d="M40 0v8q0 6 -5 6" stroke="#8a8399" strokeWidth="1.8" fill="none" />}
      <path d="M10 58V28C10 14 20 6 32 6s22 8 22 22v30l-7-6-7 6-8-6-8 6-7-6z" fill={body} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {kind === 'dns' && (
        <>
          {/* 戴眼镜、拿着分类标签的“图书管理员” */}
          <circle cx="24" cy="28" r="6" fill="none" stroke={INK} strokeWidth="2" />
          <circle cx="40" cy="28" r="6" fill="none" stroke={INK} strokeWidth="2" />
          <path d="M30 28h4" stroke={INK} strokeWidth="2" />
          <circle cx="24" cy="28" r="2.4" fill={INK} />
          <circle cx="40" cy="28" r="2.4" fill={INK} />
          <path d="M27 40h10" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <g transform="translate(46 38) rotate(14)">
            <rect x="0" y="0" width="16" height="11" rx="2" fill="#ff8c1a" stroke={INK} strokeWidth="1.6" />
            <circle cx="4" cy="5.5" r="1.6" fill="#fff" />
          </g>
        </>
      )}
      {kind === 'tls' && (
        <>
          <circle cx="24" cy="28" r="3" fill={INK} />
          <circle cx="40" cy="28" r="3" fill={INK} />
          <path d="M26 41q6-4 12 0" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <g transform="translate(44 34) rotate(-20)">
            <circle cx="0" cy="12" r="4" fill="none" stroke="#ff8c1a" strokeWidth="2.4" />
            <circle cx="10" cy="12" r="4" fill="none" stroke="#ff8c1a" strokeWidth="2.4" />
            <path d="M2 8L14 -8M8 8L-4 -8" stroke="#a49cb4" strokeWidth="3" strokeLinecap="round" />
          </g>
        </>
      )}
      {kind === 'combined' && (
        <>
          <ellipse cx="24" cy="27" rx="3.5" ry="5" fill={INK} />
          <ellipse cx="40" cy="27" rx="3.5" ry="5" fill={INK} />
          <path d="M27 39q5 4 10 0" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          {/* 过分尽职的护盾 */}
          <path d="M44 34l10-4 10 4v8q0 10-10 14q-10-4-10-14z" fill="#6b4fa0" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <path d="M50 42l3 3 6-7" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </>
      )}
      {kind === 'wifi' && (
        <>
          {/* 被微波晃晕的眼睛 + 头顶乱跳的信号 */}
          <path d="M20 25l7 6M27 25l-7 6M37 25l7 6M44 25l-7 6" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M24 42q4-4 8 0t8 0" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M18 4q4 -4 8 0t8 0t8 0t8 0" fill="none" stroke="#4c9be8" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M50 14l4 -4M54 18l5 -2" stroke="#ff8c1a" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
      {kind === 'clock' && (
        <>
          {/* 睡过头的钟表幽灵 */}
          <path d="M19 28q5 4 10 0M35 28q5 4 10 0" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="32" cy="44" r="8" fill="#fff" stroke={INK} strokeWidth="2" />
          <path d="M32 44v-5M32 44l4 2" stroke="#ff8c1a" strokeWidth="2" strokeLinecap="round" />
          <text x="48" y="14" fontSize="10" fontWeight="700" fill="#6b4fa0" fontFamily="sans-serif">z</text>
          <text x="54" y="7" fontSize="8" fontWeight="700" fill="#6b4fa0" fontFamily="sans-serif">z</text>
        </>
      )}
      {kind === 'hosts' && (
        <>
          {/* 专注软件留下的“请勿打扰”幽灵：闭着眼，举着禁止牌 */}
          <path d="M19 28h9M36 28h9" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M27 41h10" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M53 30v22" stroke="#8a5a3b" strokeWidth="2.4" />
          <circle cx="53" cy="24" r="8" fill="#fff" stroke="#c4372c" strokeWidth="2.6" />
          <path d="M47.5 29.5l11-11" stroke="#c4372c" strokeWidth="2.6" />
        </>
      )}
      {kind === 'portal' && (
        <>
          {/* 楼下咖啡馆的幽灵：围裙 + 一杯拿铁 */}
          <ellipse cx="24" cy="27" rx="3.2" ry="4.5" fill={INK} />
          <ellipse cx="40" cy="27" rx="3.2" ry="4.5" fill={INK} />
          <path d="M26 38q6 5 12 0" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M18 44h28v10l-4-3-6 3-6-3-6 3-6-3z" fill="#c58b52" opacity=".8" />
          <path d="M46 34h12l-2 14h-8z" fill="#fff" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <path d="M58 38q5 0 4 5t-5 3" fill="none" stroke={INK} strokeWidth="2" />
          <path d="M49 30q1-3 0-5M53 30q1-3 0-5" stroke="#a49cb4" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </>
      )}
      {kind === 'proxy' && (
        <>
          {/* 抓包工具变的幽灵：拿着放大镜，偷看经过的每个包 */}
          <circle cx="24" cy="28" r="3" fill={INK} />
          <circle cx="40" cy="28" r="6.5" fill="#fff" stroke={INK} strokeWidth="2.2" />
          <circle cx="40" cy="28" r="2.6" fill={INK} />
          <path d="M45 33l9 9" stroke="#8a5a3b" strokeWidth="3.4" strokeLinecap="round" />
          <ellipse cx="31" cy="42" rx="3" ry="3.6" fill={INK} />
          <rect x="4" y="40" width="9" height="7" rx="1.5" fill="#ff8c1a" stroke={INK} strokeWidth="1.4" />
        </>
      )}
      {kind === 'bandwidth' && (
        <>
          {/* 吃撑了的下载幽灵：头顶下载箭头，肚子上是进度条 */}
          <ellipse cx="24" cy="27" rx="3.5" ry="3" fill={INK} />
          <ellipse cx="40" cy="27" rx="3.5" ry="3" fill={INK} />
          <path d="M26 36q6 3 12 0" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <rect x="16" y="42" width="32" height="7" rx="3.5" fill="#fff" stroke={INK} strokeWidth="1.8" />
          <rect x="17.5" y="43.5" width="18" height="4" rx="2" fill="#3f9d5a" />
          <path d="M54 2v10M49 8l5 5 5-5" stroke="#3f9d5a" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {kind === 'phish' && (
        <>
          {/* 戴面具的冒牌货，头顶挂着鱼钩 */}
          <path d="M14 24q18-8 36 0q-2 10-10 10q-6 0-8-4q-2 4-8 4q-8 0-10-10z" fill={INK} />
          <circle cx="24" cy="27" r="2.6" fill="#fff" />
          <circle cx="40" cy="27" r="2.6" fill="#fff" />
          <path d="M25 42q7 5 14-2" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M35 14q0 6 -5 5" stroke="#8a8399" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
