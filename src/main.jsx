import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion'
import {
  Activity, AlertTriangle, ArrowDown, ArrowRight, Binary, Check, ChevronRight, Code2, Copy,
  Fingerprint, FlaskConical, KeyRound, LockKeyhole, RotateCcw, ScanLine, ShieldCheck,
  Terminal, UnlockKeyhole,
} from 'lucide-react'
import '@fontsource/space-mono/latin-400.css'
import '@fontsource/space-mono/latin-700.css'
import '@fontsource/geist/latin-400.css'
import '@fontsource/geist/latin-600.css'
import '@fontsource/geist/latin-700.css'
import './styles.css'
import {
  DEFAULT_CIPHER, DEFAULT_KEY, TOY, decryptText, encryptText, generateKey, readPrivateKey,
} from './rsa.js'

const tabs = [
  { id: 'keys', label: 'Key Generator', icon: KeyRound },
  { id: 'encrypt', label: 'Block Encryptor', icon: LockKeyhole },
  { id: 'decrypt', label: 'Block Decryptor', icon: UnlockKeyhole },
  { id: 'crack', label: 'Toy Key Cracker', icon: ScanLine },
]
const initialKey = generateKey(DEFAULT_KEY)
const spring = { type: 'spring', stiffness: 420, damping: 34 }

function CopyButton({ value, label }) {
  const [status, setStatus] = useState('')
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  async function copy() {
    try {
      await navigator.clipboard.writeText(String(value))
      setStatus('Copied')
    } catch {
      setStatus('Copy unavailable')
    }
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setStatus(''), 1500)
  }
  return (
    <motion.button type="button" className="copy-button" aria-label={'Copy ' + label}
      title={status || 'Copy ' + label} whileHover={{ scale: 1.12 }} whileTap={{ scale: 0.86 }}
      transition={spring} onClick={copy}>
      {status === 'Copied' ? <Check size={16} /> : <Copy size={16} />}
      <span className="sr-only" role="status">{status}</span>
    </motion.button>
  )
}

function Scramble({ value, version }) {
  const text = String(value)
  const reduced = useReducedMotion()
  const [animated, setAnimated] = useState(null)
  useEffect(() => {
    if (reduced) return
    const chars = /^\d+$/.test(text) ? '0123456789' : '0123456789ABCDEF'
    let frame = 0
    const timer = setInterval(() => {
      frame++
      const revealed = Math.floor(text.length * frame / 9)
      setAnimated(frame >= 9 ? null : Array.from(text, (ch, i) =>
        ch === ' ' || i < revealed ? ch : chars[(i * 7 + frame * 3) % chars.length],
      ).join(''))
      if (frame >= 9) clearInterval(timer)
    }, 34)
    return () => clearInterval(timer)
  }, [text, version, reduced])
  return <><span className="sr-only">{text}</span><span aria-hidden="true">{reduced ? text : animated ?? text}</span></>
}

function HeroGraphic() {
  const canvas = useRef(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const element = canvas.current
    const ctx = element.getContext('2d')
    if (!ctx) return
    let frame
    let ratio
    let origin
    const paths = [
      [[6, 62], [72, 62], [89, 79], [136, 79], [159, 102]],
      [[28, 150], [89, 150], [111, 128], [158, 128]],
      [[78, 181], [126, 181], [150, 157], [169, 157]],
      [[344, 43], [300, 43], [277, 66], [248, 66], [232, 82]],
      [[360, 100], [301, 100], [282, 119], [247, 119]],
      [[354, 164], [301, 164], [283, 146], [245, 146]],
      [[163, 23], [163, 49], [179, 66], [179, 78]],
      [[237, 194], [237, 176], [222, 161], [222, 150]],
    ]
    function draw(now) {
      origin ??= now
      const elapsed = (now - origin) / 1000
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.clearRect(0, 0, 370, 210)
      const glow = ctx.createRadialGradient(203, 117, 10, 203, 117, 110)
      glow.addColorStop(0, 'rgba(25,233,170,.18)')
      glow.addColorStop(1, 'rgba(25,233,170,0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, 370, 210)
      function line(points, color, width = 1) {
        ctx.beginPath()
        points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
        ctx.strokeStyle = color
        ctx.lineWidth = width
        ctx.stroke()
      }
      paths.forEach((path, i) => {
        line(path, 'rgba(55,203,161,.25)')
        const [x, y] = path[0]
        ctx.fillStyle = i % 3 === 0 ? '#51ffd0' : '#226754'
        ctx.fillRect(x - 2, y - 2, 4, 4)
        const progress = (elapsed * 0.7 + i * 0.67) % (path.length - 1)
        const segment = Math.floor(progress)
        const amount = progress % 1
        const [a, b] = path[segment]
        const [c, d] = path[segment + 1]
        ctx.fillStyle = 'rgba(109,255,213,.8)'
        ctx.fillRect(a + (c - a) * amount - 1, b + (d - b) * amount - 1, 2, 2)
      })
      for (const [radius, color] of [[65, '#153c32'], [55, '#245b4a'], [44, '#349b78']]) {
        line([[203, 116 - radius], [203 + radius, 116], [203, 116 + radius],
          [203 - radius, 116], [203, 116 - radius]], color)
      }
      ctx.setLineDash([2, 5])
      ctx.beginPath()
      ctx.arc(203, 116, 76, 0, 2 * Math.PI)
      ctx.strokeStyle = '#224a40'
      ctx.stroke()
      ctx.setLineDash([])
      if (!reduced) frame = requestAnimationFrame(draw)
    }
    function resize() {
      ratio = window.devicePixelRatio || 1
      element.width = Math.round(370 * ratio)
      element.height = Math.round(210 * ratio)
      cancelAnimationFrame(frame)
      draw(performance.now())
    }
    resize()
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [reduced])
  return <div className="hero-art" aria-hidden="true">
    <canvas ref={canvas} />
    <LockKeyhole className="hero-lock" size={30} strokeWidth={1.4} />
    <span className="art-code art-top">M<sup>e</sup> mod n</span>
    <span className="art-code art-bottom">0101 1010</span>
  </div>
}

function NumberField({ label, symbol, value, onChange }) {
  return <label className="number-field">
    <span className="field-label">{label} <span>{symbol}</span></span>
    <input inputMode="numeric" autoComplete="off" spellCheck={false} value={value}
      onChange={event => onChange(event.target.value)} />
  </label>
}

function Action({ children, icon: Icon, disabled }) {
  return <motion.button type="submit" className="action" disabled={disabled}
    whileHover={disabled ? undefined : { y: -2 }} whileTap={disabled ? undefined : { scale: 0.97 }}
    transition={spring}>
    <Icon size={17} /> {children}
  </motion.button>
}

function Alert({ children }) {
  if (!children) return null
  return <div role="alert" className="alert"><AlertTriangle size={17} /><span>{children}</span></div>
}

function PanelTitle({ icon: Icon, title, description }) {
  return <div className="panel-title">
    <span className="panel-icon"><Icon size={21} strokeWidth={1.7} /></span>
    <div><h2>{title}</h2><p>{description}</p></div>
  </div>
}

const derivation = [
  { title: 'Multiply the primes', formula: 'n = p × q' },
  { title: 'Find Euler’s totient', formula: 'φ(n) = (p − 1)(q − 1)' },
  { title: 'Solve for the inverse', formula: 'e × d ≡ 1 (mod φ(n))' },
  { title: 'Fit the largest block', formula: '25…25 < n' },
]

function KeyPanel({ inputs, setInputs, activeKey, setActiveKey, version, setVersion, error, setError }) {
  function reset() {
    setInputs(DEFAULT_KEY)
    setActiveKey(initialKey)
    setError('')
    setVersion(version + 1)
  }
  function submit(event) {
    event.preventDefault()
    try {
      setActiveKey(generateKey(inputs))
      setVersion(version + 1)
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }
  const dirty = ['p', 'q', 'e'].some(field => inputs[field].trim() !== String(activeKey[field]))
  const cards = [
    { symbol: 'n', label: 'Modulus', detail: 'p × q', value: activeKey.n, icon: Binary },
    { symbol: 'φ', label: 'Euler’s Totient', detail: '(p − 1)(q − 1)', value: activeKey.phi, icon: Activity },
    { symbol: 'd', label: 'Private Exponent', detail: 'e⁻¹ mod φ(n)', value: activeKey.d, icon: Fingerprint },
    { symbol: 'k', label: 'Block Size', detail: 'Letters per block', value: activeKey.k, icon: Code2 },
  ]
  return <div className="workspace key-workspace">
    <section className="panel key-panel">
      <PanelTitle icon={KeyRound} title="Generate RSA Keys" description="Choose two distinct primes and a public exponent." />
      <form onSubmit={submit}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[['Prime', 'p'], ['Prime', 'q'], ['Public Exponent', 'e']].map(([label, symbol]) =>
            <NumberField key={symbol} {...{ label, symbol }} value={inputs[symbol]}
              onChange={value => { setInputs({ ...inputs, [symbol]: value }); setError('') }} />)}
        </div>
        <div className="form-actions">
          <Action icon={Terminal}>Generate Keys</Action>
          <button type="button" className="quiet-button" onClick={reset}><RotateCcw size={15} /> Reset</button>
        </div>
        <Alert>{error}</Alert>
      </form>
      <div className="result-divider">
        <h3>Derived values</h3>
        <span className={dirty ? 'indicator is-muted' : 'indicator'}>{dirty ? 'LAST VALID KEY' : 'KEY VALID'}</span>
      </div>
      <div className="metric-grid">
        {cards.map(({ symbol, label, detail, value, icon: Icon }, index) =>
          <motion.div layout key={symbol} className="metric"
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04 * index }} whileHover={{ y: -3 }}>
            <div className="metric-top"><Icon size={16} /><CopyButton value={value} label={label.toLowerCase()} /></div>
            <div className="metric-label">{label} <span>{symbol}</span></div>
            <div className="metric-value"><Scramble value={value} version={version} /></div>
            <span className="metric-detail">{detail}</span>
          </motion.div>)}
      </div>
    </section>
    <aside className="panel derivation-panel">
      <div className="aside-title"><Activity size={18} /><h2>Key Derivation</h2></div>
      <ol className="derivation-list">
        {derivation.map(({ title, formula }, index) =>
          <li key={title}><span className="step-index">{String(index + 1).padStart(2, '0')}</span>
            <div><h3>{title}</h3><code>{formula}</code></div></li>)}
      </ol>
      <div className="aside-note"><ShieldCheck size={17} /><span>Modulus limit <code>n &lt; 2⁶³</code></span></div>
    </aside>
  </div>
}

function Stage({ index, title, formula, children }) {
  return <motion.section className="stage" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
    transition={{ delay: index * 0.08 }}>
    <div className="stage-heading"><span className="step-index">{String(index).padStart(2, '0')}</span>
      <div><h3>{title}</h3><code>{formula}</code></div></div>
    <div className="stage-body">{children}</div>
  </motion.section>
}

function Chips({ blocks, render }) {
  return <div className="chips">{blocks.map((block, index) => <span key={index}>{render(block)}</span>)}</div>
}

function Output({ label, value, version }) {
  return <div className="output-box">
    <div className="output-header"><span>{label}</span><CopyButton value={value} label={label.toLowerCase()} /></div>
    <div className="output-value" aria-live="polite"><Scramble {...{ value, version }} /></div>
  </div>
}

function CipherPanel({ mode, activeKey, message, setMessage, ciphertext, setCiphertext, privateInputs, setPrivateInputs, transfer }) {
  const encrypting = mode === 'encrypt'
  const [version, setVersion] = useState(0)
  const [attempted, setAttempted] = useState(false)
  let result
  let error
  try {
    result = encrypting ? encryptText(message, activeKey) : decryptText(ciphertext, readPrivateKey(privateInputs.n, privateInputs.d))
  } catch (err) {
    error = err.message
  }
  function submit(event) {
    event.preventDefault()
    setAttempted(true)
    setVersion(version + 1)
  }
  return <div className="workspace cipher-workspace">
    <section className="panel cipher-input">
      <PanelTitle icon={encrypting ? LockKeyhole : UnlockKeyhole}
        title={encrypting ? 'Encrypt a Message' : 'Decrypt Ciphertext'}
        description={encrypting ? 'Encode letters and encrypt one block at a time.' : 'Recover each letter using a private key.'} />
      <form onSubmit={submit}>
        {!encrypting && <div className="grid grid-cols-2 gap-3 mb-4">
          <NumberField label="Modulus" symbol="n" value={privateInputs.n}
            onChange={n => setPrivateInputs({ ...privateInputs, n })} />
          <NumberField label="Private Exponent" symbol="d" value={privateInputs.d}
            onChange={d => setPrivateInputs({ ...privateInputs, d })} />
        </div>}
        <label className="message-field">
          <span className="field-label">{encrypting ? 'Plaintext' : 'Ciphertext blocks'}</span>
          <textarea rows={4} spellCheck={false} value={encrypting ? message : ciphertext}
            onChange={event => (encrypting ? setMessage : setCiphertext)(event.target.value)} />
        </label>
        {encrypting && <div className="key-strip">
          <span>n <b>{String(activeKey.n)}</b></span><span>e <b>{String(activeKey.e)}</b></span>
          <span>k <b>{activeKey.k}</b></span>
        </div>}
        <div className="form-actions"><Action icon={encrypting ? LockKeyhole : UnlockKeyhole}>
          {encrypting ? 'Encrypt Message' : 'Decrypt Message'}
        </Action></div>
      </form>
      <Alert>{error && (attempted || (encrypting ? message : ciphertext)) ? error : ''}</Alert>
    </section>
    <section className="panel pipeline">
      <div className="aside-title"><Binary size={18} /><h2>{encrypting ? 'Encryption Pipeline' : 'Decryption Pipeline'}</h2></div>
      {result ? <div className="pipeline-stages" key={version}>
        <Stage index={1} title={encrypting ? 'Sanitize & pad' : 'Decrypt each block'}
          formula={encrypting ? 'A–Z only · pad with X' : 'M = Cᵈ mod n'}>
          {encrypting
            ? <><div className="clean-message">{result.clean}<mark>{result.padding}</mark></div>
              <span className="pipeline-note">{result.padding.length ? result.padding.length + ' padding character(s) added' : 'No padding needed'}</span></>
            : <Chips blocks={result.blocks} render={block => block.cipher + ' → ' + block.pairs.join('')} />}
        </Stage>
        <ArrowDown size={14} className="stage-arrow" aria-hidden="true" />
        <Stage index={2} title={encrypting ? 'Encode base-100' : 'Split base-100 pairs'} formula="A = 00 · Z = 25">
          <Chips blocks={result.blocks} render={block =>
            encrypting ? block.letters + ' → ' + block.pairs.join('') : block.pairs.join(' · ') + ' → ' + block.letters} />
        </Stage>
        <ArrowDown size={14} className="stage-arrow" aria-hidden="true" />
        <Stage index={3} title={encrypting ? 'Encrypt each block' : 'Join decoded letters'}
          formula={encrypting ? 'C = Mᵉ mod n' : 'Trailing X padding is preserved'}>
          <Output label={encrypting ? 'Ciphertext' : 'Decoded message'}
            value={encrypting ? result.ciphertext : result.plaintext} version={version} />
          {encrypting && <button type="button" className="quiet-button transfer" onClick={() => transfer(result.ciphertext)}>
            Open in Decryptor <ChevronRight size={16} />
          </button>}
        </Stage>
      </div> : <p className="empty-state">Enter valid input to see each transformation.</p>}
    </section>
  </div>
}

function CrackPanel({ analysis, start }) {
  const { divisor, key, plaintext, running, error } = analysis
  const percentage = key ? 100 : Number(divisor * 10000n / 1000017n) / 100
  return <div className="workspace cipher-workspace">
    <section className="panel cipher-input">
      <PanelTitle icon={ScanLine} title="Crack the Toy Key" description="Recover the two prime factors by trial division." />
      <div className="toy-data">
        <div><span className="field-label">Public modulus <span>n</span></span><code>{String(TOY.n)}</code></div>
        <div><span className="field-label">Public exponent <span>e</span></span><code>{String(TOY.e)}</code></div>
        <div><span className="field-label">Ciphertext</span><code>{TOY.ciphertext}</code></div>
      </div>
      <form className="form-actions" onSubmit={event => { event.preventDefault(); start() }}>
        <Action icon={ScanLine} disabled={running}>{running ? 'Testing Divisors…' : 'Crack Key'}</Action>
      </form>
      <Alert>{error}</Alert>
    </section>
    <section className="panel pipeline crack-pipeline">
      <div className="aside-title"><Activity size={18} /><h2>Trial Division</h2></div>
      <div className="progress-meta"><span>{key ? 'Factor found' : running ? 'Latest divisor tested' : 'Ready to test d = 2'}</span>
        <code>{divisor ? divisor.toLocaleString('en-US') : '—'}</code></div>
      <div className="progress-track" role="progressbar" aria-label="Trial division progress" aria-valuemin={0}
        aria-valuemax={100} aria-valuenow={percentage}>
        <motion.div initial={false} animate={{ width: percentage + '%' }} transition={{ duration: 0.18 }} />
      </div>
      <p className="pipeline-note">{key ? 'Trial divisions: ' + (divisor - 1n).toLocaleString('en-US') : 'Test n mod d until a divisor returns zero.'}</p>
      {key && <div className="pipeline-stages">
        <Stage index={1} title="Recover the factors" formula="n = p × q">
          <div className="chips"><span>p = {String(key.p)}</span><span>q = {String(key.q)}</span></div>
        </Stage>
        <Stage index={2} title="Compute the private exponent" formula="d = e⁻¹ mod φ(n)">
          <div className="chips"><span>d = {String(key.d)}</span><span>φ = {String(key.phi)}</span></div>
        </Stage>
        <Stage index={3} title="Decrypt the secret" formula="M = Cᵈ mod n">
          <Output label="Secret message" value={plaintext} />
        </Stage>
      </div>}
    </section>
  </div>
}

function App() {
  const [active, setActive] = useState('keys')
  const [inputs, setInputs] = useState(DEFAULT_KEY)
  const [activeKey, setActiveKey] = useState(initialKey)
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('STOP')
  const [ciphertext, setCiphertext] = useState(DEFAULT_CIPHER)
  const [privateInputs, setPrivateInputs] = useState({ n: String(initialKey.n), d: String(initialKey.d) })
  const [analysis, setAnalysis] = useState({ divisor: 0n })
  const worker = useRef(null)
  const tabNodes = useRef({})
  const reduced = useReducedMotion()
  useEffect(() => () => worker.current?.terminate(), [])

  function startCrack() {
    if (worker.current) return
    try {
      const next = new Worker(new URL('./factor.worker.js', import.meta.url), { type: 'module' })
      worker.current = next
      setAnalysis({ divisor: 0n, running: true })
      function finish() {
        next.terminate()
        worker.current = null
      }
      next.onmessage = ({ data }) => {
        if (data.key || data.error) finish()
        setAnalysis(previous => ({ ...previous, ...data, running: !(data.key || data.error) }))
      }
      next.onerror = () => {
        finish()
        setAnalysis(previous => ({ ...previous, running: false, error: 'The factoring worker could not run. Try again.' }))
      }
      next.postMessage(null)
    } catch {
      setAnalysis({ divisor: 0n, error: 'The factoring worker could not start.' })
    }
  }

  function navigate(event, index) {
    const destinations = { ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }
    if (!(event.key in destinations)) return
    event.preventDefault()
    const next = tabs[destinations[event.key]].id
    setActive(next)
    tabNodes.current[next]?.focus()
  }

  function transfer(value) {
    setCiphertext(value)
    setPrivateInputs({ n: String(activeKey.n), d: String(activeKey.d) })
    setActive('decrypt')
    tabNodes.current.decrypt?.focus()
  }

  return <MotionConfig reducedMotion="user" transition={spring}>
    <div className="site">
      <header className="topbar">
        <div className="shell topbar-inner">
          <div className="brand"><span className="brand-icon"><Terminal size={21} /></span><span>RSA<span className="brand-slash">/</span>LAB</span></div>
          <div className="engine"><span /> BIGINT ENGINE <span className="engine-separator">/</span> 64-BIT</div>
        </div>
      </header>
      <main className="shell">
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span /> CRYPTOGRAPHY WORKBENCH</div>
            <h1>RSA Cipher <span>Lab<span className="hero-period">.</span></span></h1>
            <p>Generate keys, visualize block encryption, and see what happens when a toy RSA modulus is small enough to factor.</p>
          </div>
          <HeroGraphic />
        </section>
        <nav className="tabs" role="tablist" aria-label="RSA tools">
          {tabs.map(({ id, label, icon: Icon }, index) => <button type="button" key={id}
            ref={node => { tabNodes.current[id] = node }}
            id={'tab-' + id} role="tab" aria-selected={active === id} aria-controls={'panel-' + id}
            tabIndex={active === id ? 0 : -1} onClick={() => setActive(id)} onKeyDown={event => navigate(event, index)}>
            {active === id && <motion.span className="tab-selected" layoutId="selected-tab" transition={spring} />}
            <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
          </button>)}
        </nav>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={active} id={'panel-' + active} role="tabpanel" aria-labelledby={'tab-' + active} tabIndex={0}
            initial={{ opacity: 0, y: reduced ? 0 : 8 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : -5 }} transition={{ duration: 0.13 }}>
            {active === 'keys' && <KeyPanel {...{
              inputs, setInputs, activeKey, setActiveKey, version, setVersion, error, setError,
            }} />}
            {(active === 'encrypt' || active === 'decrypt') && <CipherPanel mode={active} {...{
              activeKey, message, setMessage, ciphertext, setCiphertext, privateInputs, setPrivateInputs, transfer,
            }} />}
            {active === 'crack' && <CrackPanel analysis={analysis} start={startCrack} />}
          </motion.div>
        </AnimatePresence>
        <footer className="footer">
          <span><FlaskConical size={15} /> Textbook RSA · Educational demonstration</span>
          <span><Code2 size={15} /> Exact BigInt arithmetic <ArrowRight size={13} /> Base-100 encoding</span>
        </footer>
      </main>
    </div>
  </MotionConfig>
}

createRoot(document.getElementById('root')).render(<App />)
