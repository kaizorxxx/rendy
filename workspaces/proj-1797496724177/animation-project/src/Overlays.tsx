import { useSyncExternalStore } from 'react'
import { frameController } from './rendering/FrameController'
import { CAPTIONS, ENVELOPE } from './animation/Timeline'
import { LABELS, CARDS } from './animation/Keyframes'
import { easeOutBack, clamp, smooth } from './animation/math'

const pop = (t: number, t0: number, t1: number) => {
  const a = easeOutBack((t - t0) / 0.35)
  const b = 1 - smooth((t - (t1 - 0.25)) / 0.25)
  return { s: a * b, o: clamp((t - t0) / 0.12) * b }
}

function Molecule() {
  // CH3–CH2–CH=S=O (sin-propanetial-S-oksida), gambar 2D sederhana
  const a = [[70, 130, 'C', '#9AA3AE'], [170, 85, 'C', '#9AA3AE'], [270, 130, 'C', '#9AA3AE'], [370, 85, 'S', '#F2C94C'], [470, 130, 'O', '#E5546B']] as const
  return (
    <svg viewBox="0 0 540 210" width="860" height="334" style={{ display: 'block', margin: '8px auto 0' }}>
      <g stroke="#3B2F2F" strokeWidth="9" strokeLinecap="round">
        <line x1="70" y1="130" x2="170" y2="85" /><line x1="170" y1="85" x2="270" y2="130" />
        <line x1="270" y1="130" x2="364" y2="90" /><line x1="278" y1="140" x2="372" y2="100" />
        <line x1="378" y1="92" x2="464" y2="124" /><line x1="376" y1="102" x2="460" y2="136" />
      </g>
      {a.map(([x, y, l, c], i) => (
        <g key={i}><circle cx={x} cy={y} r={i === 3 ? 38 : 32} fill={c} stroke="#3B2F2F" strokeWidth="7" />
          <text x={x} y={y + 12} textAnchor="middle" fontWeight="800" fontSize="34" fill="#3B2F2F" fontFamily="Poppins, Arial">{l}</text></g>
      ))}
    </svg>
  )
}

export default function Overlays() {
  const t = useSyncExternalStore(frameController.subscribe.bind(frameController), frameController.getSnapshot)
  const f30 = Math.round(t * 30)
  const cap = CAPTIONS.find((c) => f30 >= c.start && f30 < c.end)
  const env = ENVELOPE[Math.min(ENVELOPE.length - 1, f30)] ?? 0
  const capPop = cap ? easeOutBack((f30 - cap.start) / 5) : 0
  return (
    <>
      <div className="layer grade" style={{ background: 'linear-gradient(180deg, rgba(255,200,120,.22), rgba(120,70,40,.12))' }} />
      <div className="layer vignette" />
      {LABELS.filter((l) => t >= l.t0 && t < l.t1).map((l, i) => {
        const p = pop(t, l.t0, l.t1)
        return l.kind === 'chip'
          ? <div key={i} className="chip" style={{ left: l.x, top: l.y, color: l.color, fontSize: l.size, opacity: p.o }}>{l.text}</div>
          : <div key={i} className="tag" style={{ left: l.x, top: l.y, color: l.color, fontSize: l.size, transform: `translate(-50%,-50%) scale(${p.s}) rotate(${-2 + Math.sin(t * 3) * 0.8}deg)`, opacity: p.o }}>{l.text}</div>
      })}
      {CARDS.filter((c) => t >= c.t0 && t < c.t1).map((c) => {
        const p = pop(t, c.t0, c.t1)
        const st = { opacity: p.o, transform: `scale(${0.85 + 0.15 * p.s})` }
        if (c.id === 'hook') return (
          <div key={c.id} className="card" style={{ ...st, top: 250 }}>
            <h2>KENAPA BAWANG<br />BIKIN KITA <span style={{ color: '#2AA7D9' }}>NANGIS?</span></h2>
          </div>)
        if (c.id === 'reaction') return (
          <div key={c.id} className="card" style={{ ...st, top: 230 }}>
            <h2>REAKSI KIMIA</h2>
            <p><b style={{ color: '#D99A00' }}>ENZIM</b> + <b style={{ color: '#7B49C9' }}>SULFUR</b> → <b style={{ color: '#6B5BA8' }}>GAS</b></p>
          </div>)
        if (c.id === 'chem') return (
          <div key={c.id} className="card" style={{ ...st, top: 190 }}>
            <p style={{ margin: 0, color: '#B24A5D', letterSpacing: 2 }}>ZAT PEMICU AIR MATA</p>
            <h2 style={{ fontSize: 58 }}>SIN-PROPANETIAL<br />S-OKSIDA</h2>
            <Molecule />
            <p>C₃H₆OS · mudah menguap</p>
          </div>)
        return (
          <div key={c.id} className="card" style={{ ...st, top: 250, background: 'rgba(255,250,240,.96)' }}>
            <h2 style={{ fontSize: 84 }}>BUKAN SEDIH.<br /><span style={{ color: '#2AA7D9' }}>CUMA KIMIA.</span></h2>
          </div>)
      })}
      {cap && (
        <div className="sub" style={{ transform: `scale(${0.92 + 0.08 * capPop})` }}>
          <span className="badge">NARATOR<span className="eq">{[0.4, 0.9, 0.6, 1, 0.5].map((k, i) => <i key={i} style={{ height: 6 + 26 * Math.min(1, env * k + 0.1 * Math.sin(t * 20 + i)) }} />)}</span></span>
          <div className="txt">{cap.text}</div>
        </div>
      )}
    </>
  )
}
