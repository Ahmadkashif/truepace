import type { Kind } from "@/engine/work";
const N = "#35190f", B = "#0b4f8f", G = "#a9bccb", D = "#7f97a9", W = "#fff";
const desk = (x: number) => <g key={x} transform={`translate(${x} 0)`}><path d="M0 62h36v4H0zM2 66h3v18H2zM31 66h3v18h-3z" fill={D} /><path d="M9 44h18v13H9zM17 57h2v5h-2z" fill={N} /><path d="M11 46h14v9H11z" fill="#cfe6f7" /></g>;
const chair = (x: number, y = 62) => <path key={x} d={`M${x} ${y - 14}h9v14h-9zM${x - 1} ${y}h11v4h-11zM${x} ${y + 4}h2v${80 - y}h-2zM${x + 7} ${y + 4}h2v${80 - y}h-2z`} fill={B} />;
const lamps = <path d="M24 5h38v4H24zM81 5h38v4H81zM138 5h38v4h-38z" fill={W} />;
/** Someone at work. They sway with the pace of the crew. */
function Person({ x, tool }: { x: number; tool: "vacuum" | "mop" }) {
  return <g transform={`translate(${x} 0)`}><g className="sway">
    <path d="M13 60l-3 24h6l2-17 5 17h6l-6-25z" fill={N} /><path d="M10 36q7-5 13 0l3 26H11z" fill={B} /><circle cx="17" cy="26" r="7" fill="#8a5337" /><path d="M10 25a7 7 0 0114 0z" fill={N} />
    <path d="M20 38l16 12-3 3-16-9z" fill="#8a5337" />
    {tool === "mop" ? <><path d="M34 36l10 46" stroke={N} strokeWidth="2.500" /><path d="M37 80h15l3 5H35z" fill={W} stroke={D} /></> : <><path d="M34 44l12 34" stroke={N} strokeWidth="3" /><path d="M35 50h9l5 22h-9z" fill="#ffd400" /><path d="M39 78h18v7H37z" fill={N} /></>}
  </g></g>;
}
/** One room seen from the side, as through a cut wall. */
export function Scene({ kind, who }: { kind: Kind; who?: "vacuum" | "mop" }) {
  const hard = kind === "restroom" || kind === "lobby" || kind === "kitchen";
  return (
    <svg viewBox="0 0 200 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d="M0 0h200v90H0z" fill="#eaf5fd" />{lamps}<path d="M0 84h200v6H0z" fill={hard ? "#8fa9bb" : "#5f7f99"} />
      {kind === "open" && <>{(who ? [6, 48, 152] : [8, 54, 100, 150]).map(desk)}{chair(who ? 27 : 38, 66)}{chair(who ? 141 : 137, 66)}</>}
      {kind === "office" && <><path d="M97 9h5v75h-5z" fill={G} />{desk(14)}{desk(116)}<path d="M66 30h22v54H66z" fill={G} /><circle cx="84" cy="58" r="1.800" fill={N} /><path d="M166 26h26v58h-26z" fill={D} /><path d="M169 30h20v11h-20zM169 46h20v11h-20zM169 62h20v11h-20z" fill={W} /></>}
      {kind === "meeting" && <><path d="M58 20h84v28H58z" fill={N} /><path d="M61 23h78v22H61z" fill="#cfe6f7" />{[36, 60, 84, 108, 132, 156].map(x => chair(x))}<path d="M30 58h142v5H30zM48 63h5v21h-5zM149 63h5v21h-5z" fill={D} /></>}
      {kind === "kitchen" && <><path d="M8 24h28v60H8z" fill={W} stroke={G} /><path d="M8 46h28M31 32v9M31 52v12" stroke={D} strokeWidth="2" /><path d="M40 54h70v30H40z" fill={G} /><path d="M38 50h74v5H38z" fill={N} /><path d="M66 50V40h8" stroke={D} strokeWidth="3" fill="none" /><path d="M44 18h62v16H44z" fill={G} />{chair(124)}{chair(172)}<path d="M132 56h42v4h-42zM151 60h4v24h-4z" fill={D} /></>}
      {kind === "lobby" && <><path d="M8 18h76v66H8z" fill="#bfe0f2" stroke={B} strokeWidth="4" /><path d="M46 18v66" stroke={B} strokeWidth="4" /><path d="M41 48v14M51 48v14" stroke={N} strokeWidth="2" /><path d="M108 56h56v28h-56z" fill={D} /><path d="M104 52h64v5h-64z" fill={N} /><path d="M178 66h14l-2 18h-10z" fill={N} /><path d="M185 66c-13-7-13-20-9-26 5 5 9 13 9 26 0-13 3-21 9-26 4 8 3 19-9 26z" fill="#2f7a4d" /></>}
      {kind === "restroom" && <>{[6, 42, 78].map((x, i) => <g key={x} transform={`translate(${x} 0)`}><path d="M0 22h34v58H0z" fill="#c3d6e6" />{(who ? i === 0 : i !== 1) && <><path d="M11 46h12v12H11z" fill={W} /><path d="M8 58h18c0 10-4 14-6 16v10h-6V74c-2-2-6-6-6-16z" fill={W} /></>}<path d="M0 18h3v66H0zM34 18h2v66h-2z" fill={B} /></g>)}{(who ? [152] : [124, 162]).map(x => <g key={x} transform={`translate(${x} 0)`}><path d="M2 18h26v24H2z" fill={G} /><path d="M0 54h30c0 9-6 13-15 13S0 63 0 54z" fill={W} /><path d="M13 46h3v8h-3zM12 67h6v17h-6z" fill={D} /></g>)}</>}
      {who && <Person x={who === "mop" ? 78 : 92} tool={who} />}
    </svg>
  );
}
