import React, { useState, useEffect, useRef } from 'react'

import {
  LayoutDashboard,
  ChartNoAxesCombined,
  Radio,
  ShieldAlert,
  Workflow,
  FileBarChart2,
  Settings,
  ChevronDown,
  Search,
  ArrowRight,
  X,
  ScanSearch,
  Globe2,
  EyeOff,
  Eye,
} from 'lucide-react'

import { useContext, createContext } from 'react'
import { format, api, params, severity, date } from './data'
import { Globe } from './Visuals'

export const Workspace = createContext(null)
export const useApp = () => useContext(Workspace)
export const nav = [
  ['Overview', LayoutDashboard],
  ['Live monitor', Radio],
  ['Alerts', ShieldAlert],
  ['AI Forensics', ScanSearch],
  ['Response rules', Workflow],
  ['Reports', FileBarChart2],
  ['Settings', Settings],
  ['Threat intel', Globe2],
  ['Model performance', ChartNoAxesCombined],
]
export function Logo() {
  return (
    <div className="brand">
      <svg
        width="39"
        height="39"
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="gem" x1=".1" x2=".85" y1=".1" y2=".9">
            <stop stopColor="#d0c0ff" />
            <stop offset=".62" stopColor="#9971ff" />
            <stop offset="1" stopColor="#6240ec" />
          </linearGradient>
        </defs>
        <path
          d="M20 1 37 7v10c0 11-8 18-17 22C11 35 3 28 3 17V7L20 1Z"
          fill="url(#gem)"
        />
        <path
          d="M20 5.6 33 10v7c0 8-6.1 14.7-13 17.8C12 31.1 7 25 7 17v-7Z"
          fill="#18132f"
        />
        <path
          d="M9 21 16 11l4-1.6L31 25h-5l-6-9-3 5h5l2.4 4H12l-1.5-1.8Z"
          fill="#bda5ff"
        />
        <path d="M20 16 13.9 25H9l11-15.6Z" fill="#f1eaff" />
      </svg>
      AI LAD<small>2.0</small>
    </div>
  )
}
export function Select({
  value,
  options,
  change,
  icon: Icon,
  label,
  disabled,
}) {
  return (
    <label className="select">
      {Icon && <Icon size={16} />}
      <span>{value}</span>
      <ChevronDown size={14} />
      <select
        aria-label={label}
        disabled={disabled}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  )
}
export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <button
      aria-label={label}
      role="switch"
      disabled={disabled}
      aria-checked={checked}
      className="switch"
      onClick={onChange}
    >
      <i />
    </button>
  )
}
export function Severity({ value }) {
  return (
    <span className={'severity ' + value}>
      <i />
      {value}
    </span>
  )
}
export function Status({ value }) {
  return (
    <span className={'state ' + value.split(' ')[0]}>
      <i />
      {value}
    </span>
  )
}
export function Modal({ title, close, children, type = '' }) {
  const box = useRef(null)
  useEffect(() => {
    const node = box.current,
      el = document.activeElement
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    if (!node.contains(el)) node.focus()
    function trap(e) {
      if (e.key !== 'Tab') return
      const tabbable = [
        ...node.querySelectorAll(
          'button:not([disabled]),input,select,[tabindex="0"]',
        ),
      ]
      if (!tabbable.length) return
      if (
        e.shiftKey &&
        (document.activeElement === tabbable[0] ||
          document.activeElement === node)
      ) {
        e.preventDefault()
        tabbable.at(-1).focus()
      } else if (!e.shiftKey && document.activeElement === tabbable.at(-1)) {
        e.preventDefault()
        tabbable[0].focus()
      }
    }
    document.addEventListener('keydown', trap)
    return () => {
      document.removeEventListener('keydown', trap)
      document.body.style.overflow = prev
      el?.focus?.({ preventScroll: true })
    }
  }, [])
  return (
    <div
      className={'shade ' + type}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="modal"
      >
        <div className="modalTitle between inline">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </div>
  )
}
export function Field({ value, change, placeholder }) {
  return (
    <div className="textFilter">
      <Search size={16} />
      <input
        placeholder={placeholder}
        aria-label={placeholder}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
      {value && (
        <button
          className="icon"
          aria-label="Clear search"
          onClick={() => change('')}
        >
          <X />
        </button>
      )}
    </div>
  )
}

export function Input({ label, ...props }) {
  return (
    <label>
      {label}
      <input {...props} />
    </label>
  )
}
export function Dates({ from, to, setFrom, setTo }) {
  return (
    <>
      <Input
        label="From"
        type="date"
        value={from}
        onChange={(e) => setFrom(e.target.value)}
      />
      <Input
        label="Through"
        type="date"
        value={to}
        onChange={(e) => setTo(e.target.value)}
      />
    </>
  )
}
export function Picker({
  label,
  value,
  options,
  change,
  disabled,
  optionLabel,
}) {
  return (
    <label>
      {label}
      <select
        disabled={disabled}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {optionLabel ? optionLabel(o) : o}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Card({ title, children, tools, cls = '' }) {
  return (
    <section className={'panel ' + cls}>
      <div className="panelTop">
        <h3>{title}</h3>
        {tools && <div className="push inline">{tools}</div>}
      </div>
      {children}
    </section>
  )
}
export function Blank({ children }) {
  return <div className="empty">{children}</div>
}
export function Btn({ primary = false, children, ...rest }) {
  return (
    <button
      type="button"
      className={'btn ' + (primary ? 'primary' : '')}
      {...rest}
    >
      {children}
    </button>
  )
}
export function Auth({ refresh, recovery, setRecovery }) {
  const [mode, setMode] = useState('login'),
    [busy, setBusy] = useState(false),
    [err, error] = useState(''),
    [visible, show] = useState(false)
  const register = mode === 'register',
    reset = mode === 'reset'
  async function run(body, demo = false) {
    setBusy(true)
    error('')
    try {
      const res = await api(body ? 'auth/' + mode : 'guest', body || {})
      if (res.recovery) setRecovery(res.recovery)
      await refresh(demo ? 'demo' : undefined)
    } catch (e) {
      error(e.message)
    } finally {
      setBusy(false)
    }
  }
  const switchTo = (m) => {
    show(false)
    setMode(m)
    error('')
  }
  return (
    <main className="login">
      <section className="hero">
        <Logo />
        <div className="atlas">
          <Globe motion={true} expanded hero />
          <svg className="orbit" viewBox="-260 -260 520 520" aria-hidden="true">
            <circle r="233" strokeDasharray="1 5" />
            <circle r="222" />
            {[0, 90, 180, 270].map((a) => (
              <path
                key={a}
                transform={'rotate(' + a + ')'}
                d="M0 -241v19 M-5 -233H5"
              />
            ))}
          </svg>
        </div>
        <div className="heroCopy">
          <h1>Log anomaly detection</h1>
          <p>
            Monitor log activity, investigate alerts and trace incidents in one
            workspace.
          </p>
        </div>
      </section>
      <section className="entry">
        <div className="entryInner">
          <div className="inline eyebrow">
            <span className="dot" />
            AI LAD workspace
          </div>
          <h1>
            {register
              ? 'Create account'
              : reset
                ? 'Reset password'
                : 'Welcome back'}
          </h1>
          <p>
            {register
              ? 'Keep your logs and reports in a private workspace.'
              : reset
                ? 'Use the recovery code saved when you created this account.'
                : 'Sign in to your AI LAD workspace.'}
          </p>
          <form
            className="form"
            onSubmit={(e) => {
              e.preventDefault()
              run({
                ...Object.fromEntries(new FormData(e.currentTarget)),
                remember: !!e.currentTarget.remember?.checked,
              })
            }}
          >
            {register && (
              <Input label="Name" name="name" maxLength="60" required />
            )}
            <Input
              label="Email"
              type="email"
              name="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
            {reset && <Input label="Recovery code" name="code" required />}
            <div className="pwd">
              <Input
                label={reset ? 'New password' : 'Password'}
                name="password"
                type={visible ? 'text' : 'password'}
                autoComplete={
                  mode === 'login' ? 'current-password' : 'new-password'
                }
                placeholder={
                  mode === 'login'
                    ? 'Enter your password'
                    : 'At least 15 characters'
                }
                minLength={mode === 'login' ? 8 : 15}
                required
              />
              <button
                type="button"
                aria-label={visible ? 'Hide password' : 'Show password'}
                aria-pressed={visible}
                className="icon"
                onClick={() => show(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
            {mode === 'login' && (
              <div className="inline between">
                <label className="check">
                  <input type="checkbox" name="remember" />
                  Remember me
                </label>
                <button
                  type="button"
                  className="textBtn"
                  onClick={() => switchTo('reset')}
                >
                  Forgot password?
                </button>
              </div>
            )}
            {err && (
              <p role="alert" className="Critical">
                {err}
              </p>
            )}
            <button type="submit" disabled={busy} className="btn primary wide">
              {busy
                ? 'Connecting…'
                : register
                  ? 'Create account'
                  : reset
                    ? 'Reset password'
                    : 'Sign in'}
              <ArrowRight />
            </button>
          </form>
          <button
            className="textBtn center"
            onClick={() => switchTo(mode === 'login' ? 'register' : 'login')}
          >
            {mode === 'login' ? 'Create an account' : 'Back to sign in'}
          </button>
          <div className="divider">
            <span>or</span>
          </div>
          <div className="guestActions">
            <Btn disabled={busy} onClick={() => run(null)}>
              Continue as guest
            </Btn>
            <Btn disabled={busy} onClick={() => run(null, true)}>
              Try demo data <ArrowRight />
            </Btn>
          </div>
          <small>
            Both options open a guest workspace for up to 5,000 logs. Data expires on sign-out or session expiry.
          </small>
        </div>
      </section>
    </main>
  )
}
export function useLogs(query, paused = false, enabled = true) {
  const { version } = useApp()
  const [result, set] = useState(null)
  const url = 'logs?' + params(query)
  const reload = useRef(null)
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    const { signal } = controller
    let pending = false
    let queued = false
    // Background refreshes coalesce. Only changing the query cancels a response.
    async function load() {
      if (pending) {
        queued = true
        return
      }
      pending = true
      try {
        const response = await api(url, undefined, undefined, signal)
        if (!signal.aborted) set({ ...response, url })
      } catch (error) {
        if (!signal.aborted)
          set({ url, rows: [], count: 0, error: error.message })
      } finally {
        pending = false
        if (queued && !signal.aborted) {
          queued = false
          load()
        }
      }
    }
    const t = setTimeout(() => {
      reload.current = load
      load()
    }, 100)
    return () => {
      reload.current = null
      clearTimeout(t)
      controller.abort()
    }
  }, [url, enabled])
  useEffect(() => {
    if (!paused) reload.current?.()
  }, [paused, version])
  return result?.url === url
    ? { ...result, retry: () => reload.current?.() }
    : { rows: [], count: 0, loading: enabled }
}
export function Pager({ offset, setOffset, count }) {
  return (
    <div className="panelFoot inline between">
      <span>
        {count
          ? format(offset + 1) +
            '–' +
            format(Math.min(count, offset + 100)) +
            ' of ' +
            format(count)
          : '0 records'}
      </span>
      <div className="inline">
        <Btn
          disabled={!offset}
          onClick={() => setOffset(Math.max(0, offset - 100))}
        >
          Previous
        </Btn>
        <Btn
          disabled={offset + 100 >= count}
          onClick={() => setOffset(offset + 100)}
        >
          Next
        </Btn>
      </div>
    </div>
  )
}
