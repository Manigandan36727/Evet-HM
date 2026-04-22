import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { ref, set, onValue, off, update, get } from 'firebase/database'
import { db } from './firebase.js'

// ─── Colors (Pink & Sky Blue Theme) ────────────────────────────────────────
const C = {
  p1:     '#f472b6', // Pink (Player 1)
  p2:     '#38bdf8', // Sky Blue (Player 2)
  accent: '#fbbf24', // Gold accent (kept for highlights)
  gold:   '#fbbf24',
  danger: '#f87171',
  bg:     '#0c0a1a', // Slightly darker purple-black background
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function genCode() {
  return Array.from({ length: 5 }, () => Math.floor(Math.random() * 10)).join('')
}

// ─── Responsive hook ─────────────────────────────────────────────────────────
function useViewport() {
  const [w, setW] = useState(window.innerWidth)
  useEffect(() => {
    const fn = () => setW(window.innerWidth)
    window.addEventListener('resize', fn)
    return () => window.removeEventListener('resize', fn)
  }, [])
  return { isMobile: w < 640, isTablet: w >= 640 && w < 1024, isDesktop: w >= 1024, w }
}

// ─── StarField ────────────────────────────────────────────────────────────────
function StarField() {
  const stars = useMemo(() =>
    Array.from({ length: 140 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      s: Math.random() * 2.5 + 0.4,
      d: Math.random() * 5,
    })), [])

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0, overflow: 'hidden' }}>
      {stars.map(s => (
        <div key={s.id} style={{
          position: 'absolute', left: s.x + '%', top: s.y + '%',
          width: s.s, height: s.s, borderRadius: '50%', background: '#fff',
          animation: `twinkle ${2.5 + s.d}s ease-in-out infinite alternate`,
          animationDelay: s.d + 's',
        }} />
      ))}
      <div style={{ position: 'absolute', top: '-5%', left: '-15%', width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, #f472b616 0%, transparent 65%)', filter: 'blur(50px)' }} />
      <div style={{ position: 'absolute', bottom: '-10%', right: '-10%', width: 700, height: 700, borderRadius: '50%', background: 'radial-gradient(circle, #38bdf812 0%, transparent 65%)', filter: 'blur(60px)' }} />
      <div style={{ position: 'absolute', top: '35%', left: '30%', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, #f472b608 0%, transparent 60%)', filter: 'blur(70px)' }} />
    </div>
  )
}

// ─── Particles ────────────────────────────────────────────────────────────────
function Particles({ trigger, color = C.p1, count = 45 }) {
  const [ps, setPs] = useState([])
  useEffect(() => {
    if (!trigger) return
    setPs(Array.from({ length: count }, (_, i) => ({
      id: Date.now() + i,
      x: 45 + Math.random() * 10,
      y: 40 + Math.random() * 20,
      vx: (Math.random() - 0.5) * 340,
      vy: -(Math.random() * 280 + 100),
      size: Math.random() * 11 + 4,
      color: [color, '#fff', C.gold, C.accent][Math.floor(Math.random() * 4)],
      isSquare: Math.random() > 0.55,
    })))
    const t = setTimeout(() => setPs([]), 1700)
    return () => clearTimeout(t)
  }, [trigger])

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9999, overflow: 'hidden' }}>
      {ps.map(p => (
        <div key={p.id} style={{
          position: 'absolute',
          left: p.x + '%', top: p.y + '%',
          width: p.size, height: p.size,
          borderRadius: p.isSquare ? 3 : '50%',
          background: p.color,
          boxShadow: `0 0 8px ${p.color}`,
          '--vx': p.vx + 'px', '--vy': p.vy + 'px',
          animation: 'float-up 1.5s cubic-bezier(0.25,0.46,0.45,0.94) forwards',
        }} />
      ))}
    </div>
  )
}

// ─── Avatar ───────────────────────────────────────────────────────────────────
function Avatar({ name, color, size = 44, pulse = false, online = false }) {
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      {pulse && (
        <div style={{
          position: 'absolute', inset: -8, borderRadius: '50%',
          border: `2px solid ${color}`,
          animation: 'pulse-ring 1.6s ease-out infinite',
          pointerEvents: 'none',
        }} />
      )}
      <div style={{
        width: size, height: size, borderRadius: '50%',
        background: `radial-gradient(circle at 33% 33%, ${color}55, ${color}11)`,
        border: `2px solid ${color}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: Math.round(size * 0.34), fontWeight: 700, color,
        fontFamily: "'Space Mono', monospace",
        boxShadow: `0 0 18px ${color}55, inset 0 0 12px ${color}11`,
        letterSpacing: -1,
      }}>
        {(name || '?').slice(0, 2).toUpperCase()}
      </div>
      {online && (
        <div style={{
          position: 'absolute', bottom: 1, right: 1,
          width: size * 0.22, height: size * 0.22,
          borderRadius: '50%', background: C.p2,
          border: `2px solid ${C.bg}`,
          boxShadow: `0 0 8px ${C.p2}`,
        }} />
      )}
    </div>
  )
}

// ─── ArrowClue ────────────────────────────────────────────────────────────────
function ArrowClue({ direction, animate = false, size = 36 }) {
  const [vis, setVis] = useState(!animate)
  useEffect(() => {
    if (animate) { const t = setTimeout(() => setVis(true), 80); return () => clearTimeout(t) }
  }, [animate])
  if (!direction) return null
  const up = direction === 'above'
  const col = up ? C.p2 : C.danger
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
      opacity: vis ? 1 : 0,
      transform: vis ? 'scale(1)' : 'scale(0)',
      animation: vis ? 'clue-pop 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards' : 'none',
    }}>
      <div style={{
        fontSize: size, color: col, lineHeight: 1,
        textShadow: `0 0 22px ${col}, 0 0 44px ${col}77`,
        animation: vis ? 'bounce-y 0.65s ease-in-out infinite alternate' : 'none',
      }}>{up ? '↑' : '↓'}</div>
      <div style={{
        fontSize: 9, fontWeight: 700, letterSpacing: 3, color: col,
        textTransform: 'uppercase', background: col + '20',
        padding: '2px 8px', borderRadius: 20, border: `1px solid ${col}44`,
      }}>{up ? 'above' : 'below'}</div>
    </div>
  )
}

// ─── Number Roller ────────────────────────────────────────────────────────────
function NumberRoller({ value, color, size = 52 }) {
  const [display, setDisplay] = useState('??')
  const [rolling, setRolling] = useState(false)
  useEffect(() => {
    if (!value && value !== 0) return
    setRolling(true)
    let n = 0
    const iv = setInterval(() => {
      setDisplay(Math.floor(Math.random() * 99) + 1)
      n++
      if (n > 15) { clearInterval(iv); setDisplay(value); setRolling(false) }
    }, 50)
    return () => clearInterval(iv)
  }, [value])

  return (
    <div style={{
      fontSize: size, fontWeight: 900, color,
      fontFamily: "'Space Mono', monospace",
      textShadow: `0 0 32px ${color}aa, 0 0 64px ${color}44`,
      display: 'inline-block',
      minWidth: size * 1.7, textAlign: 'center',
      transform: rolling ? 'scale(1.1) skewX(-4deg)' : 'scale(1)',
      transition: 'transform 0.12s',
      letterSpacing: -2, lineHeight: 1,
      animation: rolling ? 'number-shake 0.15s ease infinite' : 'none',
    }}>{display}</div>
  )
}

// ─── Clue Pills (history of clues for the guesser) ───────────────────────────
function CluePills({ clues, color, isMobile }) {
  if (!clues.length) return (
    <p style={{ fontSize: 12, color: '#ffffff33', margin: '0 0 10px', fontStyle: 'italic' }}>
      No clues yet — make your first guess!
    </p>
  )
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
      {clues.map((c, i) => {
        const up = c.dir === 'above'
        const col = up ? C.p2 : C.danger
        return (
          <div key={i} style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            background: col + '1c', border: `1px solid ${col}44`,
            borderRadius: 20, padding: '4px 11px',
            fontSize: isMobile ? 11 : 12, color: col, fontWeight: 700,
            animation: 'slide-up 0.3s ease forwards',
          }}>
            <span style={{ fontSize: 15 }}>{up ? '↑' : '↓'}</span>
            <span>{c.guess}</span>
          </div>
        )
      })}
    </div>
  )
}

// ─── History Row ──────────────────────────────────────────────────────────────
function HistoryRow({ entry, p1Name, p2Name, idx, isMobile }) {
  const [vis, setVis] = useState(false)
  useEffect(() => { const t = setTimeout(() => setVis(true), idx * 60); return () => clearTimeout(t) }, [])
  const isP1 = entry.by === 'p1'
  const col = isP1 ? C.p1 : C.p2
  const name = isP1 ? p1Name : p2Name

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: isMobile ? 10 : 16,
      padding: isMobile ? '10px 0' : '12px 0',
      borderBottom: '1px solid #ffffff0c',
      opacity: vis ? 1 : 0,
      transform: vis ? 'translateX(0)' : `translateX(${isP1 ? -28 : 28}px)`,
      transition: 'all 0.42s cubic-bezier(0.34,1.2,0.64,1)',
    }}>
      <Avatar name={name} color={col} size={isMobile ? 32 : 40} />
      <div style={{
        fontSize: isMobile ? 26 : 34, fontWeight: 900, color: col,
        fontFamily: "'Space Mono', monospace",
        textShadow: `0 0 16px ${col}66`,
        minWidth: isMobile ? 44 : 56, lineHeight: 1,
      }}>{entry.val}</div>
      {entry.clue
        ? <ArrowClue direction={entry.clue} animate size={isMobile ? 28 : 36} />
        : entry.exact
          ? <div style={{
              fontSize: 10, fontWeight: 700, letterSpacing: 2,
              background: C.gold + '22', color: C.gold,
              border: `1px solid ${C.gold}55`, borderRadius: 20,
              padding: '4px 12px', textTransform: 'uppercase',
              boxShadow: `0 0 16px ${C.gold}44`,
              animation: 'glow-breathe 1.4s ease-in-out infinite',
              '--gc': C.gold + '44',
            }}>✓ exact!</div>
          : <div style={{ fontSize: 11, color: '#ffffff22', fontStyle: 'italic' }}>awaiting clue…</div>
      }
    </div>
  )
}

// ─── GlowInput ────────────────────────────────────────────────────────────────
function GlowInput({ id, type = 'text', placeholder, maxLength, glowColor = C.p1, center = false, large = false, autoCapitalize = 'off' }) {
  const [focused, setFocused] = useState(false)
  return (
    <input
      id={id} type={type} placeholder={placeholder} maxLength={maxLength}
      autoCapitalize={autoCapitalize} autoComplete="off" spellCheck={false}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={{
        width: '100%', padding: large ? '16px 18px' : '13px 16px',
        background: focused ? '#ffffff0f' : '#ffffff08',
        border: `1.5px solid ${focused ? glowColor : '#ffffff1c'}`,
        borderRadius: 12, color: '#fff',
        fontSize: large ? 24 : 15,
        fontFamily: "'Space Mono', monospace",
        outline: 'none', transition: 'all 0.25s',
        boxShadow: focused ? `0 0 24px ${glowColor}33` : 'none',
        marginBottom: 4, display: 'block',
        textAlign: center ? 'center' : 'left',
        letterSpacing: center ? 4 : 0,
      }}
    />
  )
}

// ─── GlowButton ───────────────────────────────────────────────────────────────
function GlowButton({ onClick, children, color = C.p1, secondary = false, disabled = false, fullWidth = true }) {
  const [pressed, setPressed] = useState(false)
  const [hovered, setHovered] = useState(false)
  return (
    <button
      onClick={disabled ? undefined : onClick}
      onMouseDown={() => setPressed(true)}
      onMouseUp={() => setPressed(false)}
      onMouseLeave={() => { setPressed(false); setHovered(false) }}
      onMouseEnter={() => setHovered(true)}
      onTouchStart={() => setPressed(true)}
      onTouchEnd={() => { setPressed(false) }}
      style={{
        width: fullWidth ? '100%' : 'auto',
        padding: '13px 22px', marginBottom: 8,
        background: secondary ? 'transparent'
          : disabled ? '#ffffff0a'
          : `linear-gradient(135deg, ${color}dd, ${color}88)`,
        border: `1.5px solid ${disabled ? '#ffffff18' : secondary ? color + '55' : color + 'aa'}`,
        borderRadius: 12,
        color: disabled ? '#ffffff44' : secondary ? color : '#fff',
        fontSize: 13, fontWeight: 700, letterSpacing: 2,
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'all 0.18s cubic-bezier(0.34,1.56,0.64,1)',
        fontFamily: "'Space Mono', monospace",
        transform: pressed ? 'scale(0.96)' : hovered && !disabled ? 'scale(1.02)' : 'scale(1)',
        boxShadow: secondary || disabled ? 'none' : `0 0 28px ${color}44, 0 4px 20px ${color}33`,
        textTransform: 'uppercase', position: 'relative', overflow: 'hidden',
      }}
    >
      {!secondary && !disabled && hovered && (
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(90deg, transparent, #ffffff1a, transparent)',
          animation: 'shimmer-slide 0.75s linear',
          backgroundSize: '200% 100%',
        }} />
      )}
      {children}
    </button>
  )
}

// ─── Card ─────────────────────────────────────────────────────────────────────
function Card({ children, glow, style: extra = {} }) {
  return (
    <div style={{
      background: '#ffffff07', backdropFilter: 'blur(18px)',
      border: `1px solid ${glow ? glow + '44' : '#ffffff10'}`,
      borderRadius: 20, padding: '22px 20px', marginBottom: 16,
      boxShadow: glow ? `0 0 44px ${glow}1c, 0 8px 32px #00000055` : '0 8px 32px #00000033',
      position: 'relative', overflow: 'hidden', ...extra,
    }}>
      {glow && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 1,
          background: `linear-gradient(90deg, transparent, ${glow}77, transparent)`,
        }} />
      )}
      {children}
    </div>
  )
}

// ─── Scanner Line ─────────────────────────────────────────────────────────────
function Scanner({ color }) {
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 'inherit', pointerEvents: 'none' }}>
      <div style={{
        position: 'absolute', left: 0, right: 0, height: 2,
        background: `linear-gradient(90deg, transparent, ${color}99, transparent)`,
        animation: 'scanner-line 3.5s linear infinite',
      }} />
    </div>
  )
}

// ─── Label ────────────────────────────────────────────────────────────────────
function Label({ children }) {
  return (
    <div style={{
      fontSize: 10, fontWeight: 700, letterSpacing: 3.5,
      color: '#ffffff44', textTransform: 'uppercase',
      marginBottom: 6, marginTop: 14,
    }}>{children}</div>
  )
}

// ─── ErrorMsg ─────────────────────────────────────────────────────────────────
function Err({ msg }) {
  return msg
    ? <div style={{ fontSize: 12, color: C.danger, margin: '4px 0 6px', paddingLeft: 4, animation: 'slide-up 0.2s ease' }}>⚠ {msg}</div>
    : null
}

// ─── Metric card ─────────────────────────────────────────────────────────────
function Metric({ label, value, color, isMobile }) {
  return (
    <div style={{
      background: '#ffffff08', border: `1px solid ${color}33`,
      borderRadius: 14, padding: isMobile ? '10px 8px' : '14px 16px',
      textAlign: 'center', flex: 1,
      boxShadow: `0 0 18px ${color}11`,
    }}>
      <div style={{ fontSize: 9, letterSpacing: 2.5, color: '#ffffff44', textTransform: 'uppercase', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: isMobile ? 22 : 28, fontWeight: 900, color, fontFamily: "'Space Mono', monospace", textShadow: `0 0 14px ${color}66` }}>{value}</div>
    </div>
  )
}

// ─── Spinner ──────────────────────────────────────────────────────────────────
function Spinner({ color = C.p1, label = 'Connecting…' }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '28px 0' }}>
      <div style={{ position: 'relative', width: 56, height: 56 }}>
        <div style={{
          position: 'absolute', inset: 0, borderRadius: '50%',
          border: `3px solid ${color}22`, borderTopColor: color,
          animation: 'spin 0.85s linear infinite',
        }} />
        <div style={{
          position: 'absolute', inset: 9, borderRadius: '50%',
          border: `2px solid ${color}11`, borderBottomColor: color + 'aa',
          animation: 'spin-rev 1.3s linear infinite',
        }} />
        <div style={{
          position: 'absolute', inset: '50%', transform: 'translate(-50%,-50%)',
          width: 8, height: 8, borderRadius: '50%', background: color,
          boxShadow: `0 0 10px ${color}`,
        }} />
      </div>
      <div style={{ fontSize: 13, color: '#ffffff55', letterSpacing: 1, textAlign: 'center' }}>{label}</div>
    </div>
  )
}

// ─── Code Display ─────────────────────────────────────────────────────────────
function CodeDisplay({ code, isMobile }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', gap: isMobile ? 6 : 10, margin: '16px 0' }}>
      {(code || '-----').split('').map((d, i) => (
        <div key={i} style={{
          width: isMobile ? 46 : 60, height: isMobile ? 60 : 76,
          background: '#f472b614', border: '1.5px solid #f472b655',
          borderRadius: 13, display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: isMobile ? 26 : 34, fontWeight: 900, color: C.p1,
          fontFamily: "'Space Mono', monospace",
          textShadow: `0 0 22px ${C.p1}99`,
          boxShadow: `0 0 14px ${C.p1}22`,
          animation: `digit-in 0.5s cubic-bezier(0.34,1.56,0.64,1) ${i * 0.07}s both`,
        }}>{d}</div>
      ))}
    </div>
  )
}

// ─── Turn Banner ──────────────────────────────────────────────────────────────
function TurnBanner({ text, color, isMobile }) {
  return (
    <div style={{
      textAlign: 'center', padding: isMobile ? '10px 14px' : '13px 22px',
      background: color + '16', border: `1px solid ${color}44`,
      borderRadius: 14, marginBottom: 16,
      fontSize: isMobile ? 11 : 13, fontWeight: 700, letterSpacing: 2.5,
      color, textTransform: 'uppercase',
      animation: 'glow-breathe 2s ease-in-out infinite',
      '--gc': color + '22',
    }}>{text}</div>
  )
}

// ─── Connection Status Badge ───────────────────────────────────────────────────
function ConnectionBadge({ connected, isMobile }) {
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      background: connected ? C.p2 + '14' : C.danger + '14',
      border: `1px solid ${connected ? C.p2 : C.danger}44`,
      borderRadius: 20, padding: '5px 12px',
      fontSize: isMobile ? 10 : 11, color: connected ? C.p2 : C.danger,
      fontWeight: 700, letterSpacing: 1.5, textTransform: 'uppercase',
      animation: connected ? 'connected-flash 2s ease infinite' : 'none',
    }}>
      <div style={{
        width: 7, height: 7, borderRadius: '50%',
        background: connected ? C.p2 : C.danger,
        boxShadow: `0 0 8px ${connected ? C.p2 : C.danger}`,
      }} />
      {connected ? 'online' : 'connecting…'}
    </div>
  )
}

// ─── APP ─────────────────────────────────────────────────────────────────────
const INIT_G = {
  code: '', myRole: '', myName: '', mySecret: 0,
  p1Name: '', p2Name: '', p1Secret: 0, p2Secret: 0,
  p1Guesses: 0, p2Guesses: 0,
  phase: '', history: [], pendingGuess: null,
}

export default function App() {
  const { isMobile, isTablet, isDesktop } = useViewport()
  const [screen, setScreen]         = useState('home')
  const [G, setG]                   = useState(INIT_G)
  const [errors, setErrors]         = useState({})
  const [ptrigger, setPtrigger]     = useState(0)
  const [pcolor, setPcolor]         = useState(C.p1)
  const [dbConnected, setDbConnected] = useState(false)
  const [joiningError, setJoiningError] = useState('')
  const listenerRef = useRef(null)

  // ── responsive sizing ──
  const maxW = isDesktop ? 680 : isTablet ? 520 : '100%'
  const px   = isDesktop ? 40  : isTablet ? 28  : 16

  // ── helpers ──
  const boom = (col) => { setPcolor(col || C.p1); setPtrigger(t => t + 1) }
  const go   = (s)   => setScreen(s)

  // ── detach firebase listener ──
  const detachListener = useCallback(() => {
    if (listenerRef.current) {
      off(listenerRef.current)
      listenerRef.current = null
    }
  }, [])

  // ── attach real-time listener on a game ref ──
  const listenGame = useCallback((code, myRole, myName, mySecret) => {
    detachListener()
    const gameRef = ref(db, `games/${code}`)
    listenerRef.current = gameRef
    onValue(gameRef, (snap) => {
      const data = snap.val()
      if (!data) return
      setDbConnected(true)
      setG(prev => ({
        ...prev,
        code,
        myRole,
        myName,
        mySecret,
        p1Name:    data.p1Name    || prev.p1Name,
        p2Name:    data.p2Name    || prev.p2Name,
        p1Secret:  data.p1Secret  || prev.p1Secret,
        p2Secret:  data.p2Secret  || prev.p2Secret,
        p1Guesses: data.p1Guesses ?? prev.p1Guesses,
        p2Guesses: data.p2Guesses ?? prev.p2Guesses,
        phase:     data.phase     || prev.phase,
        history:   data.history   ? Object.values(data.history) : prev.history,
        pendingGuess: data.pendingGuess ?? prev.pendingGuess,
      }))

      // Navigate to correct screen based on phase
      if (data.phase === 'waiting') {
        // host stays on lobby, joiner already moved
      } else if (data.phase === 'p1-win' || data.phase === 'p2-win') {
        boom(data.phase === 'p1-win' ? C.p1 : C.p2)
        setTimeout(() => boom(data.phase === 'p1-win' ? C.p1 : C.p2), 450)
        go('win')
      } else if (data.phase && data.phase !== '') {
        go('game')
      }
    })
  }, [detachListener])

  // ── validate form fields ──
  const validate = (fields) => {
    const e = {}
    if ('name' in fields && !fields.name.trim())              e.name = 'Name is required'
    if ('num'  in fields && (!fields.num || fields.num < 1 || fields.num > 99)) e.num  = 'Enter a number between 1 and 99'
    if ('code' in fields && (fields.code.length !== 5 || isNaN(parseInt(fields.code)))) e.code = 'Enter the 5-digit code'
    return e
  }

  // ── CREATE GAME ──────────────────────────────────────────────────────────
  async function createGame() {
    const name = (document.getElementById('c-name')?.value || '').trim()
    const num  = parseInt(document.getElementById('c-num')?.value  || 0)
    const e = validate({ name, num })
    if (Object.keys(e).length) { setErrors(e); return }
    setErrors({})

    const code = genCode()
    const gameData = {
      p1Name: name, p1Secret: num,
      p2Name: '', p2Secret: 0,
      phase: 'waiting',
      p1Guesses: 0, p2Guesses: 0,
      history: [], pendingGuess: null,
      createdAt: Date.now(),
    }

    try {
      await set(ref(db, `games/${code}`), gameData)
      setG(prev => ({ ...prev, code, myRole: 'p1', myName: name, mySecret: num, p1Name: name }))
      boom(C.p1)
      go('lobby')
      listenGame(code, 'p1', name, num)
    } catch (err) {
      setErrors({ submit: 'Failed to create game. Check your Firebase config.' })
    }
  }

  // ── JOIN GAME ────────────────────────────────────────────────────────────
  async function joinGame() {
    const name = (document.getElementById('j-name')?.value || '').trim()
    const code = (document.getElementById('j-code')?.value || '').trim()
    const num  = parseInt(document.getElementById('j-num')?.value  || 0)
    const e = validate({ name, code, num })
    if (Object.keys(e).length) { setErrors(e); return }
    setErrors({})
    setJoiningError('')

    try {
      const snap = await get(ref(db, `games/${code}`))
      const data = snap.val()
      if (!data)                    { setErrors({ code: 'Game not found. Check the code.' }); return }
      if (data.phase !== 'waiting') { setErrors({ code: 'Game already started or finished.' }); return }

      await update(ref(db, `games/${code}`), {
        p2Name: name, p2Secret: num, phase: 'p1-guess',
      })

      setG(prev => ({
        ...prev, code, myRole: 'p2', myName: name, mySecret: num,
        p1Name: data.p1Name, p1Secret: data.p1Secret,
        p2Name: name, p2Secret: num,
      }))
      boom(C.p2)
      go('game')
      listenGame(code, 'p2', name, num)
    } catch (err) {
      setErrors({ code: 'Could not join. Check Firebase config or game code.' })
    }
  }

  // ── isMyTurn ─────────────────────────────────────────────────────────────
  const isMyTurn = useCallback((phase, role) => {
    return (
      (phase === 'p1-guess' && role === 'p1') ||
      (phase === 'p2-clue'  && role === 'p2') ||
      (phase === 'p2-guess' && role === 'p2') ||
      (phase === 'p1-clue'  && role === 'p1')
    )
  }, [])

  // ── SUBMIT GUESS ─────────────────────────────────────────────────────────
  async function submitGuess() {
    const val = parseInt(document.getElementById('guess-input')?.value || 0)
    if (!val || val < 1 || val > 99) { setErrors({ guess: 'Enter a number from 1 to 99' }); return }
    setErrors({})

    const isP1turn = G.phase === 'p1-guess'
    const secret   = isP1turn ? G.p2Secret : G.p1Secret
    const guesser  = isP1turn ? 'p1' : 'p2'
    const newEntry = { type: 'guess', by: guesser, val }
    const newHistory = [...(G.history || []), newEntry]
    const newP1G = isP1turn ? G.p1Guesses + 1 : G.p1Guesses
    const newP2G = !isP1turn ? G.p2Guesses + 1 : G.p2Guesses

    if (val === secret) {
      newEntry.exact = true
      const winner = isP1turn ? 'p1' : 'p2'
      await update(ref(db, `games/${G.code}`), {
        history: newHistory,
        phase: winner + '-win',
        p1Guesses: newP1G, p2Guesses: newP2G,
        pendingGuess: val,
      })
      return
    }

    const nextPhase = isP1turn ? 'p2-clue' : 'p1-clue'
    await update(ref(db, `games/${G.code}`), {
      history: newHistory,
      phase: nextPhase,
      p1Guesses: newP1G, p2Guesses: newP2G,
      pendingGuess: val,
    })
    document.getElementById('guess-input').value = ''
    boom(isP1turn ? C.p1 : C.p2)
  }

  // ── GIVE CLUE ────────────────────────────────────────────────────────────
  async function giveClue(dir) {
    const pg        = G.pendingGuess
    const isP2clue  = G.phase === 'p2-clue'
    const nextPhase = isP2clue ? 'p2-guess' : 'p1-guess'

    // stamp the clue onto the matching history entry
    const updatedHistory = (G.history || []).map(h =>
      h.type === 'guess' && h.val === pg && h.by === (isP2clue ? 'p1' : 'p2') && !h.clue
        ? { ...h, clue: dir }
        : h
    )

    await update(ref(db, `games/${G.code}`), {
      history: updatedHistory,
      phase: nextPhase,
      pendingGuess: null,
    })
    boom(dir === 'above' ? C.p2 : C.danger)
  }

  // ── RESET ────────────────────────────────────────────────────────────────
  function resetAll() {
    detachListener()
    setDbConnected(false)
    setG(INIT_G)
    setErrors({})
    setJoiningError('')
    go('home')
  }

  // ── my clues (what the opponent told me so far) ───────────────────────────
  const myClues = useMemo(() => {
    return (G.history || [])
      .filter(h => h.type === 'guess' && h.by === G.myRole && h.clue)
      .map(h => ({ guess: h.val, dir: h.clue }))
  }, [G.history, G.myRole])

  const bannerColor = (G.phase === 'p1-guess' || G.phase === 'p1-clue') ? C.p1 : C.p2
  const bannerName  = (G.phase === 'p1-guess' || G.phase === 'p1-clue') ? G.p1Name : G.p2Name
  const round       = Math.floor(((G.history || []).filter(h => h.type === 'guess').length) / 2) + 1

  // ─── RENDER ───────────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100vh', background: C.bg, color: '#fff', position: 'relative' }}>
      <StarField />
      <Particles trigger={ptrigger} color={pcolor} count={isMobile ? 32 : 55} />

      {/* ── centered wrapper ── */}
      <div style={{
        position: 'relative', zIndex: 1,
        maxWidth: maxW, margin: '0 auto',
        padding: `${isMobile ? 20 : 44}px ${px}px ${isMobile ? 40 : 56}px`,
        minHeight: '100vh',
      }}>

        {/* ═══════════════════════════════ HOME ══════════════════════════════ */}
        {screen === 'home' && (
          <div style={{ animation: 'slide-up 0.55s cubic-bezier(0.34,1.2,0.64,1) both' }}>
            {/* Title */}
            <div style={{ textAlign: 'center', marginBottom: isMobile ? 30 : 48, paddingTop: isMobile ? 10 : 28 }}>
              <div style={{ position: 'relative', display: 'inline-block' }}>
                <div style={{
                  fontSize: isMobile ? 52 : isDesktop ? 80 : 64,
                  fontWeight: 900, fontFamily: "'Syne', sans-serif",
                  letterSpacing: -3, lineHeight: 1,
                  background: `linear-gradient(135deg, ${C.p1} 0%, ${C.accent} 50%, ${C.p2} 100%)`,
                  WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}>Evet-HM</div>
                <div style={{ fontSize: isMobile ? 10 : 12, letterSpacing: 5, color: '#ffffff40', textTransform: 'uppercase', marginTop: 8 }}>
                  multiplayer number game
                </div>
                {/* Orbit dots */}
                {[
                  { r: 80, dur: 2.8, col: C.p1, dx: 0, dy: 0 },
                  { r: 100, dur: 3.5, col: C.p2, dx: 20, dy: -10 },
                  { r: 70,  dur: 2.2, col: C.accent, dx: -10, dy: 10 },
                ].map((o, i) => (
                  <div key={i} style={{
                    position: 'absolute', top: '50%', left: '50%',
                    width: 7, height: 7, borderRadius: '50%',
                    background: o.col, boxShadow: `0 0 10px ${o.col}`,
                    animation: `orbit ${o.dur}s linear infinite`,
                    '--r': o.r + 'px',
                    animationDelay: i * 0.6 + 's',
                    marginLeft: o.dx, marginTop: o.dy,
                    transformOrigin: '0 0',
                  }} />
                ))}
              </div>
            </div>

            {/* VS Card */}
            <Card glow={C.p1} style={{ padding: isMobile ? '28px 20px' : '40px 36px', textAlign: 'center' }}>
              <Scanner color={C.p1} />
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: isMobile ? 20 : 36, marginBottom: 22 }}>
                <div style={{ textAlign: 'center' }}>
                  <Avatar name="P1" color={C.p1} size={isMobile ? 54 : 72} pulse />
                  <div style={{ fontSize: 10, color: C.p1, marginTop: 8, letterSpacing: 2.5 }}>PLAYER 1</div>
                </div>
                <div style={{ fontSize: isMobile ? 26 : 38, color: '#ffffff22', fontFamily: "'Syne', sans-serif", fontWeight: 900 }}>VS</div>
                <div style={{ textAlign: 'center' }}>
                  <Avatar name="P2" color={C.p2} size={isMobile ? 54 : 72} pulse />
                  <div style={{ fontSize: 10, color: C.p2, marginTop: 8, letterSpacing: 2.5 }}>PLAYER 2</div>
                </div>
              </div>
              <p style={{ fontSize: isMobile ? 13 : 14, color: '#ffffff55', lineHeight: 1.8, marginBottom: 26, maxWidth: 380, margin: '0 auto 26px' }}>
                Each player secretly picks a number 1–99.<br />
                Take turns guessing — clues guide you to the answer.<br />
                <span style={{ color: C.gold }}>First to guess exactly wins!</span>
              </p>
              <GlowButton onClick={() => { setErrors({}); boom(C.p1); go('create') }} color={C.p1}>
                🎮 Create a Game
              </GlowButton>
              <GlowButton onClick={() => { setErrors({}); boom(C.p2); go('join') }} color={C.p2} secondary>
                🔗 Join with a Code
              </GlowButton>
            </Card>

            {/* How-to steps */}
            <Card style={{ padding: isMobile ? '18px 16px' : '24px 26px' }}>
              <div style={{ fontSize: 10, letterSpacing: 3, color: '#ffffff40', textTransform: 'uppercase', marginBottom: 14 }}>How to play</div>
              {[
                { icon: '🔒', text: 'Both players secretly set a number 1–99',      col: C.p1 },
                { icon: '🎯', text: 'Player 1 starts — guess Player 2\'s number',   col: C.p2 },
                { icon: '↑↓', text: 'The other player gives a clue: above or below', col: C.accent },
                { icon: '🔄', text: 'Then Player 2 guesses Player 1\'s number',     col: C.p1 },
                { icon: '🏆', text: 'First player to guess exactly wins!',           col: C.gold },
              ].map((s, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: 14,
                  padding: '9px 0', borderBottom: i < 4 ? '1px solid #ffffff08' : 'none',
                  animation: `slide-up 0.4s ${i * 0.07}s both`,
                }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: '50%',
                    background: s.col + '1c', border: `1px solid ${s.col}33`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 16, flexShrink: 0,
                  }}>{s.icon}</div>
                  <div style={{ fontSize: isMobile ? 12 : 13, color: '#ffffffcc', lineHeight: 1.45 }}>{s.text}</div>
                </div>
              ))}
            </Card>

            {/* Internet play note */}
            <div style={{
              background: C.p2 + '0e', border: `1px solid ${C.p2}33`,
              borderRadius: 14, padding: isMobile ? '14px 16px' : '16px 20px',
              fontSize: isMobile ? 11 : 12, color: C.p2 + 'cc', lineHeight: 1.7,
            }}>
              <span style={{ fontWeight: 700 }}>🌐 Real internet play</span> — this game uses Firebase Realtime Database.
              Two players on different devices anywhere in the world can play together using a 5-digit game code.
              See README.md for Firebase setup.
            </div>
          </div>
        )}

        {/* ══════════════════════════════ CREATE ═════════════════════════════ */}
        {screen === 'create' && (
          <div style={{ animation: 'slide-in-right 0.42s cubic-bezier(0.34,1.2,0.64,1) both' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <button onClick={() => go('home')} style={{
                background: '#ffffff0d', border: '1px solid #ffffff18', borderRadius: 10,
                color: '#fff', width: 38, height: 38, cursor: 'pointer', fontSize: 18,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>←</button>
              <div>
                <div style={{ fontSize: isMobile ? 20 : 26, fontWeight: 900, fontFamily: "'Syne', sans-serif", color: C.p1 }}>Create Game</div>
                <div style={{ fontSize: 11, color: '#ffffff44', letterSpacing: 1.5 }}>You'll be Player 1</div>
              </div>
            </div>
            <Card glow={C.p1}>
              <Scanner color={C.p1} />
              <Label>Your name</Label>
              <GlowInput id="c-name" placeholder="Enter your name…" maxLength={16} glowColor={C.p1} />
              <Err msg={errors.name} />
              <Label>Your secret number (1 – 99)</Label>
              <GlowInput id="c-num" type="number" placeholder="Pick a secret number…" glowColor={C.p1} />
              <Err msg={errors.num} />
              <Err msg={errors.submit} />
              <div style={{ marginTop: 20 }}>
                <GlowButton onClick={createGame} color={C.p1}>Generate Game Code →</GlowButton>
              </div>
            </Card>
          </div>
        )}

        {/* ═══════════════════════════════ LOBBY ═════════════════════════════ */}
        {screen === 'lobby' && (
          <div style={{ animation: 'slide-in-right 0.42s cubic-bezier(0.34,1.2,0.64,1) both' }}>
            <Card glow={C.p1} style={{ textAlign: 'center', padding: isMobile ? '28px 20px' : '44px 36px' }}>
              <Scanner color={C.p1} />
              <div style={{ marginBottom: 6 }}>
                <ConnectionBadge connected={dbConnected} isMobile={isMobile} />
              </div>
              <div style={{ fontSize: isMobile ? 13 : 15, color: '#ffffff66', margin: '14px 0 4px', fontWeight: 700, letterSpacing: 1 }}>
                Share this code with your opponent
              </div>
              <div style={{ fontSize: isMobile ? 11 : 12, color: '#ffffff33', marginBottom: 4 }}>
                They can be anywhere in the world — as long as they have internet!
              </div>
              <CodeDisplay code={G.code} isMobile={isMobile} />
              <Spinner color={C.p1} label="Waiting for opponent to join…" />
              {/* Ripple rings */}
              <div style={{ position: 'relative', height: 0, overflow: 'visible' }}>
                {[0, 1, 2].map(i => (
                  <div key={i} style={{
                    position: 'absolute', top: -28, left: '50%', transform: 'translateX(-50%)',
                    width: 60, height: 60, borderRadius: '50%',
                    border: `2px solid ${C.p1}44`,
                    animation: `ripple-out 2.4s ease-out infinite`,
                    animationDelay: i * 0.7 + 's',
                    pointerEvents: 'none',
                  }} />
                ))}
              </div>
              <div style={{ marginTop: 16 }}>
                <GlowButton onClick={resetAll} color={C.danger} secondary>Cancel</GlowButton>
              </div>
            </Card>
          </div>
        )}

        {/* ════════════════════════════════ JOIN ═════════════════════════════ */}
        {screen === 'join' && (
          <div style={{ animation: 'slide-in-left 0.42s cubic-bezier(0.34,1.2,0.64,1) both' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <button onClick={() => go('home')} style={{
                background: '#ffffff0d', border: '1px solid #ffffff18', borderRadius: 10,
                color: '#fff', width: 38, height: 38, cursor: 'pointer', fontSize: 18,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>←</button>
              <div>
                <div style={{ fontSize: isMobile ? 20 : 26, fontWeight: 900, fontFamily: "'Syne', sans-serif", color: C.p2 }}>Join Game</div>
                <div style={{ fontSize: 11, color: '#ffffff44', letterSpacing: 1.5 }}>You'll be Player 2</div>
              </div>
            </div>
            <Card glow={C.p2}>
              <Scanner color={C.p2} />
              <Label>Your name</Label>
              <GlowInput id="j-name" placeholder="Enter your name…" maxLength={16} glowColor={C.p2} />
              <Err msg={errors.name} />
              <Label>Game code (5 digits)</Label>
              <GlowInput id="j-code" placeholder="— — — — —" maxLength={5} glowColor={C.p2} center large />
              <Err msg={errors.code} />
              <Label>Your secret number (1 – 99)</Label>
              <GlowInput id="j-num" type="number" placeholder="Pick a secret number…" glowColor={C.p2} />
              <Err msg={errors.num} />
              <div style={{ marginTop: 20 }}>
                <GlowButton onClick={joinGame} color={C.p2}>Join Game →</GlowButton>
              </div>
            </Card>
          </div>
        )}

        {/* ════════════════════════════════ GAME ═════════════════════════════ */}
        {screen === 'game' && (
          <div style={{ animation: 'slide-up 0.5s cubic-bezier(0.34,1.2,0.64,1) both' }}>
            {/* Top bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <ConnectionBadge connected={dbConnected} isMobile={isMobile} />
              <div style={{ fontSize: 10, color: '#ffffff44', letterSpacing: 2 }}>CODE: {G.code}</div>
            </div>

            {/* Turn banner */}
            <TurnBanner text={`${bannerName || '…'}'s turn`} color={bannerColor} isMobile={isMobile} />

            {/* Scores */}
            <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
              <Metric label={G.p1Name || 'P1'} value={G.p1Guesses} color={C.p1} isMobile={isMobile} />
              <Metric label="round" value={round} color="#ffffff30" isMobile={isMobile} />
              <Metric label={G.p2Name || 'P2'} value={G.p2Guesses} color={C.p2} isMobile={isMobile} />
            </div>

            {/* Secret reminder */}
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              background: '#ffffff08', border: '1px solid #ffffff12',
              borderRadius: 10, padding: '8px 14px', marginBottom: 14,
              fontSize: 12, color: '#ffffff66',
            }}>
              Your secret number:&nbsp;
              <span style={{ color: G.myRole === 'p1' ? C.p1 : C.p2, fontWeight: 700, fontSize: 18 }}>{G.mySecret}</span>
            </div>

            {/* Action card */}
            {isMyTurn(G.phase, G.myRole) ? (
              <Card glow={G.myRole === 'p1' ? C.p1 : C.p2}>
                <Scanner color={G.myRole === 'p1' ? C.p1 : C.p2} />

                {/* GUESS phase */}
                {(G.phase === 'p1-guess' || G.phase === 'p2-guess') && (
                  <>
                    <div style={{ fontSize: 11, letterSpacing: 2.5, color: '#ffffff44', textTransform: 'uppercase', marginBottom: 12 }}>
                      Guess {G.phase === 'p1-guess' ? G.p2Name : G.p1Name}'s number
                    </div>
                    <CluePills clues={myClues} color={G.myRole === 'p1' ? C.p1 : C.p2} isMobile={isMobile} />
                    <GlowInput
                      id="guess-input"
                      type="number"
                      placeholder="Your guess…"
                      glowColor={G.myRole === 'p1' ? C.p1 : C.p2}
                      center large
                    />
                    <Err msg={errors.guess} />
                    <div style={{ marginTop: 10 }}>
                      <GlowButton onClick={submitGuess} color={G.myRole === 'p1' ? C.p1 : C.p2}>
                        Submit Guess
                      </GlowButton>
                    </div>
                  </>
                )}

                {/* CLUE phase */}
                {(G.phase === 'p2-clue' || G.phase === 'p1-clue') && (
                  <>
                    <div style={{ fontSize: 13, color: '#ffffff77', marginBottom: 10 }}>
                      {G.phase === 'p2-clue' ? G.p1Name : G.p2Name} guessed:
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 22 }}>
                      <NumberRoller value={G.pendingGuess} color={G.phase === 'p2-clue' ? C.p1 : C.p2} size={isMobile ? 48 : 64} />
                    </div>
                    <div style={{ fontSize: 13, color: '#ffffff55', textAlign: 'center', marginBottom: 16 }}>
                      Is your secret number above or below {G.pendingGuess}?
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      {[
                        { dir: 'above', label: 'Above ↑', col: C.p2 },
                        { dir: 'below', label: 'Below ↓', col: C.danger },
                      ].map(btn => (
                        <button key={btn.dir} onClick={() => giveClue(btn.dir)} style={{
                          padding: isMobile ? '20px 8px' : '26px 12px',
                          background: btn.col + '16',
                          border: `1.5px solid ${btn.col}66`,
                          borderRadius: 14, color: btn.col,
                          cursor: 'pointer', fontSize: isMobile ? 30 : 40,
                          display: 'flex', flexDirection: 'column',
                          alignItems: 'center', gap: 6,
                          transition: 'all 0.2s',
                          fontFamily: "'Space Mono', monospace",
                        }}
                          onMouseEnter={e => e.currentTarget.style.background = btn.col + '28'}
                          onMouseLeave={e => e.currentTarget.style.background = btn.col + '16'}
                          onTouchStart={e => e.currentTarget.style.background = btn.col + '28'}
                          onTouchEnd={e => e.currentTarget.style.background = btn.col + '16'}
                        >
                          {btn.dir === 'above' ? '↑' : '↓'}
                          <div style={{ fontSize: 9, letterSpacing: 3, textTransform: 'uppercase' }}>
                            {btn.dir}
                          </div>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </Card>
            ) : (
              <Card>
                <Spinner
                  color={G.myRole === 'p1' ? C.p2 : C.p1}
                  label={`Waiting for ${G.myRole === 'p1' ? G.p2Name : G.p1Name}…`}
                />
              </Card>
            )}

            {/* History */}
            {(G.history || []).filter(h => h.type === 'guess').length > 0 && (
              <Card style={{ padding: isMobile ? '16px 14px' : '20px 22px' }}>
                <div style={{ fontSize: 10, letterSpacing: 3, color: '#ffffff38', textTransform: 'uppercase', marginBottom: 12 }}>
                  Game history
                </div>
                {[...(G.history || [])].filter(h => h.type === 'guess').reverse().map((h, i) => (
                  <HistoryRow key={i} entry={h} p1Name={G.p1Name} p2Name={G.p2Name} idx={i} isMobile={isMobile} />
                ))}
              </Card>
            )}
          </div>
        )}

        {/* ════════════════════════════════ WIN ══════════════════════════════ */}
        {screen === 'win' && (
          <div style={{ animation: 'win-pop 0.65s cubic-bezier(0.34,1.56,0.64,1) both', textAlign: 'center', paddingTop: isMobile ? 20 : 44 }}>
            <Card glow={C.gold} style={{ padding: isMobile ? '32px 20px' : '52px 44px' }}>
              <Scanner color={C.gold} />
              <div style={{ fontSize: isMobile ? 70 : 88, lineHeight: 1, marginBottom: 18, animation: 'bounce-y 0.55s ease-in-out infinite alternate' }}>
                🏆
              </div>
              <div style={{
                fontSize: isMobile ? 30 : 44, fontWeight: 900,
                fontFamily: "'Syne', sans-serif", letterSpacing: -1,
                background: `linear-gradient(135deg, ${C.gold}, ${C.accent})`,
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                backgroundClip: 'text', marginBottom: 10,
              }}>
                {(G.phase === 'p1-win' ? G.p1Name : G.p2Name)} wins!
              </div>
              <div style={{ fontSize: isMobile ? 13 : 15, color: '#ffffff44', marginBottom: 30 }}>
                cracked the secret number first 🎯
              </div>

              {/* Score */}
              <div style={{ display: 'flex', gap: 12, marginBottom: 28 }}>
                <Metric label={G.p1Name + ' guesses'} value={G.p1Guesses} color={C.p1} isMobile={isMobile} />
                <Metric label={G.p2Name + ' guesses'} value={G.p2Guesses} color={C.p2} isMobile={isMobile} />
              </div>

              {/* Secret reveal */}
              <div style={{ display: 'flex', justifyContent: 'center', gap: isMobile ? 20 : 36, marginBottom: 30 }}>
                {[
                  { name: G.p1Name, secret: G.p1Secret, color: C.p1 },
                  { name: G.p2Name, secret: G.p2Secret, color: C.p2 },
                ].map((p, i) => (
                  <div key={i} style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 9, letterSpacing: 2.5, color: p.color + '88', textTransform: 'uppercase', marginBottom: 6 }}>
                      {p.name}'s number
                    </div>
                    <NumberRoller value={p.secret} color={p.color} size={isMobile ? 44 : 56} />
                  </div>
                ))}
              </div>

              <GlowButton onClick={resetAll} color={C.gold}>Play Again</GlowButton>
            </Card>

            {/* Full history */}
            {(G.history || []).filter(h => h.type === 'guess').length > 0 && (
              <Card style={{ padding: isMobile ? '16px 14px' : '20px 22px', textAlign: 'left' }}>
                <div style={{ fontSize: 10, letterSpacing: 3, color: '#ffffff38', textTransform: 'uppercase', marginBottom: 12 }}>
                  Full game history
                </div>
                {[...(G.history || [])].filter(h => h.type === 'guess').reverse().map((h, i) => (
                  <HistoryRow key={i} entry={h} p1Name={G.p1Name} p2Name={G.p2Name} idx={i} isMobile={isMobile} />
                ))}
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  )
}