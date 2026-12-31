import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  TriangleAlert,
  ShieldCheck,
  ShieldAlert,
  Settings,
  PanelLeft,
  ChevronRight,
  Search,
  Bell,
  ArrowRight,
  ArrowLeft,
  Clock3,
  Download,
  Activity,
  Check,
  Layers3,
  Plus,
  Pause,
  SquareTerminal,
  Info,
} from 'lucide-react'

import {
  modes,
  modeName,
  format,
  ago,
  api,
  recordActivity,
  severity,
  titleOf,
  periods,
  ranges,
} from './data'
import { Origins, Activity as ActivityPlot, Spark } from './Visuals'
import {
  useApp,
  Workspace,
  Auth,
  Logo,
  Select,
  Modal,
  Toggle,
  nav,
  Card,
  Blank,
  Btn,
  useLogs,
} from './ui'

import {
  Alerts,
  Monitor,
  ImportLogs,
  Details,
  useStream,
  ReplayBar,
  Breakdown,
} from './Monitor'
import { Performance } from './Performance'
import { Reports, Forensics, Intel } from './Analysis'
import { Rules, RuleEditor, SettingsPanel, beep } from './Manage'

function Summary() {
  const { data, open, go } = useApp()
  const cards = [
    ['Logs processed', 'total', Layers3, 'var(--plot)', () => go(1)],
    ['Anomalies', 'alerts', Activity, 'var(--warn)', () => open('chart')],
    ['Logs filtered', 'filtered', ShieldCheck, 'var(--mint)', () => go(7)],
    ['Open alerts', 'active', TriangleAlert, 'var(--pink)', () => go(2, true)],
  ]
  return (
    <div className="metrics">
      {cards.map(([label, k, Icon, color, act]) => {
        const diff = data.metrics[k] - (data.previous?.[k] || 0)
        return (
          <button
            key={k}
            className="metric"
            style={{ '--accent': color }}
            onClick={act}
          >
            <div className="metricTop">
              <span className="colorBox">
                <Icon />
              </span>
              {label}
            </div>
            <div className="big">{format(data.metrics[k])}</div>
            {data.metrics.total || data.previous?.total ? (
              <div className="trend">
                {data.previous ? (
                  <>
                    <b
                      className={
                        diff && (k === 'alerts' || k === 'active')
                          ? diff > 0
                            ? 'bad'
                            : 'good'
                          : ''
                      }
                    >
                      {diff > 0 ? '+' : ''}
                      {format(diff)}
                    </b>{' '}
                    vs prior period
                  </>
                ) : k === 'total' ? (
                  data.upload ? (
                    'Latest import'
                  ) : (
                    'Entire history'
                  )
                ) : k === 'active' ? (
                  'Unresolved'
                ) : data.metrics.total ? (
                  ((data.metrics[k] / data.metrics.total) * 100).toLocaleString(
                    'en-US',
                    { maximumFractionDigits: 2 },
                  ) + '% of logs'
                ) : (
                  'No data'
                )}
              </div>
            ) : null}
            {!!data.metrics[k] && (
              <Spark series={data.series.map((b) => b[k])} color={color} />
            )}
          </button>
        )
      })}
    </div>
  )
}

function Overview() {
  const { data, open, stream, showAllTime, period } = useApp()
  return (
    <>
      <Summary />
      <div className="plots">
        <ActivityPlot
          data={data}
          onExpand={() => open('chart')}
          emptyAction={
            <div className="chartFirst">
              {stream.live ? (
                'Waiting for incoming logs'
              ) : data.workspace_totals?.logs && period !== 0 ? (
                <>
                  No logs in this period
                  <button className="textBtn" onClick={showAllTime}>
                    Show all time <ArrowRight size={14} />
                  </button>
                </>
              ) : (
                <>
                  No logs yet
                  <button className="textBtn" onClick={() => open('demo')}>
                    Try demo data <ArrowRight size={14} />
                  </button>
                  <button className="textBtn" onClick={() => open('import')}>
                    Import a file or connect a stream <ArrowRight size={14} />
                  </button>
                </>
              )}
            </div>
          }
        />
        <Origins
          locations={data.locations}
          motion={data.user.prefs.motion}
          onExpand={() => open('map')}
        />
      </div>
      <Alerts overview />
      {['severity', 'ip', 'actions'].some((k) => data.groups[k]?.length) && (
        <div className="insights">
          {[
            ['severity', 'Alert severity'],
            ['ip', 'Top source IPs'],
            ['actions', 'Rule actions'],
          ].map(([k, t]) => (
            <Card key={k} title={t}>
              <Breakdown rows={data.groups[k]} />
            </Card>
          ))}
        </div>
      )}
    </>
  )
}
function SearchBox() {
  const { go, pick } = useApp()
  const [q, Q] = useState('')
  const result = useLogs({ q })
  const [cursor, setCursor] = useState(0)
  const options = [
    ...nav
      .map(([label, Icon], i) => ({
        label,
        Icon,
        sub: 'Workspace',
        action: () => go(i),
      }))
      .filter((r) => r.label.toLowerCase().includes(q.toLowerCase())),
    ...result.rows.slice(0, 15).map((r) => ({
      label: titleOf(r),
      Icon: r.alert ? ShieldAlert : SquareTerminal,
      sub: '#' + r.id + ' · ' + r.source + ' · ' + r.ip,
      action: () => pick(r),
    })),
  ]
  return (
    <div
      className="searchBody"
      onKeyDown={(e) => {
        if (!options.length || !['ArrowUp', 'ArrowDown'].includes(e.key)) return
        e.preventDefault()
        const next =
          (cursor + (e.key === 'ArrowDown' ? 1 : -1) + options.length) %
          options.length
        setCursor(next)
        e.currentTarget
          .querySelectorAll('.option')
          [next]?.scrollIntoView({ block: 'nearest' })
        e.currentTarget.querySelector('input').focus({ preventScroll: true })
      }}
    >
      <div className="textFilter">
        <Search size={16} />
        <input
          autoFocus
          placeholder="Find pages, alerts, logs or IPs"
          value={q}
          aria-label="Search workspace"
          onChange={(e) => {
            Q(e.target.value)
            setCursor(0)
          }}
          onKeyDown={(e) =>
            e.key === 'Enter' && (options[cursor] || options[0])?.action()
          }
        />
      </div>
      {options.map(({ label, Icon, sub, action }, i) => (
        <button
          className={'option' + (cursor === i ? ' highlighted' : '')}
          key={i}
          onClick={action}
          onFocus={() => setCursor(i)}
        >
          <Icon />
          <span>
            {label}
            <small>{sub}</small>
          </span>
          <ChevronRight />
        </button>
      ))}
      {!options.length && <Blank>No matching items</Blank>}
    </div>
  )
}
function ServiceHealth({ data, offline }) {
  const services = [
    ['Backend', offline ? 'Offline' : 'Online'],
    ['Detector', offline ? 'Unknown' : data.health?.detector || 'Unknown'],
    ['Cloud AI', offline ? 'Unknown' : data.health?.cloud || 'Unknown'],
  ]
  return (
    <section className="model" aria-label="Service health">
      <div className="inline systemTitle">
        <Activity size={15} />
        Service health
      </div>
      {services.map(([label, status]) => (
        <div className="inline between serviceRow" key={label}>
          {label}
          <span className="serviceStatus" data-status={status}>
            <i />
            {status}
          </span>
        </div>
      ))}
      <div
        className="inline between serviceRow"
        title="Latest workspace request, including network time"
      >
        API response
        <span className="latency">{offline ? '—' : data.latency + ' ms'}</span>
      </div>
    </section>
  )
}

function Main({
  data,
  offline,
  refresh,
  notify,
  range,
  setRange,
  version,
  recovery,
  setRecovery,
}) {
  const u = data.user,
    p = u.prefs
  const [page, setPage] = useState(0),
    [arg, setArg] = useState(null),
    [modal, open] = useState(data.startDemo ? 'demo' : ''),
    [selected, select] = useState(null),
    [editing, E] = useState(null),
    [busy, B] = useState(false),
    [analysis, setAnalysis] = useState(null),
    [scope, scopeSet] = useState(null),
    [read, seen] = useState(0)
  const stream = useStream(refresh, notify, setRange, u)
  const [clearing, setClearing] = useState(false)
  const clearLogs = async () => {
    setClearing(true)
    stream.stop()
    try {
      const counts = await api(
        'logs',
        { confirm: true, epoch: u.epoch, workspace: u.id },
        'DELETE',
      )
      setRange(1)
      go(0)
      await refresh()
      notify(
        'Cleared ' +
          format(counts.logs) +
          ' logs and ' +
          format(counts.alerts) +
          ' alerts',
      )
    } catch (e) {
      notify(e.message)
    } finally {
      setClearing(false)
    }
  }
  const last = useRef(null)
  const period = periods[range]
  const close = () => open('')
  function go(i, value = null) {
    setPage(i)
    setArg(value)
    close()
    window.scrollTo(0, 0)
  }
  function pick(row) {
    select(row)
    open('detail')
  }
  function edit(row) {
    E(row)
    open('rule')
  }
  async function run(fn, message) {
    try {
      const result = await fn()
      if (message) notify(message)
      await refresh()
      return result
    } catch (e) {
      notify(e.message)
    }
  }
  const [changingMode, setChangingMode] = useState(false)
  const setPrefs = (next) => run(() => api('settings', next))
  async function changeMode(mode) {
    if (mode === p.mode || changingMode || stream.live) return
    setChangingMode(true)
    try {
      if (await setPrefs({ ...p, mode }))
        notify(modes[mode].name + ' enabled for new logs')
    } finally {
      setChangingMode(false)
    }
  }
  const analyze = async (fn) => {
    B(true)
    try {
      setAnalysis(await fn())
      notify('Analysis saved')
      await refresh()
    } finally {
      B(false)
    }
  }
  function investigate(r) {
    scopeSet(r)
    setAnalysis(null)
    go(3)
  }
  const logout = () => {
    if (
      u.guest &&
      !confirm('Signing out deletes this guest workspace. Continue?')
    )
      return
    stream.stop()
    run(() => api('logout', {}))
  }
  useEffect(() => {
    const keys = (e) => {
      if (
        e.key === '/' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !document.querySelector('.shade') &&
        !e.target.closest('input, textarea, select, [contenteditable]')
      ) {
        e.preventDefault()
        open('search')
      }
      if (e.key === 'Escape') close()
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        open('search')
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [])
  const newest = data.notifications[0]
  useEffect(() => {
    if (last.current !== null && newest?.id > last.current) {
      if (p.sound) beep()
      if (p.desktop && window.Notification?.permission === 'granted')
        new Notification('AI LAD · ' + newest.severity, {
          body: 'New alert from ' + newest.source,
        })
    }
    last.current = Math.max(last.current || 0, newest?.id || 0)
  }, [newest?.id])
  const picker = (
    <Select
      label="Time period"
      options={ranges}
      value={ranges[range]}
      change={(v) => setRange(ranges.indexOf(v))}
      icon={Clock3}
    />
  )
  const navItem = (i) => {
    const [name, Icon] = nav[i]
    return (
      <button
        key={i}
        className={'navItem ' + (page === i ? 'active' : '')}
        aria-label={name}
        title={name}
        aria-current={page === i ? 'page' : undefined}
        onClick={() => go(i)}
      >
        <Icon />
        <span>{name}</span>
        {i === 2 && data.metrics.active > 0 && (
          <b>{format(data.metrics.active)}</b>
        )}
        {i === 1 && stream.live && <em />}
      </button>
    )
  }
  return (
    <Workspace.Provider
      value={{
        data,
        version,
        refresh,
        notify,
        stream,
        run,
        open,
        close,
        go,
        pick,
        period,
        showAllTime: () => setRange(3),
        investigate,
        setPrefs,
        changeMode,
        changingMode,
        logout,
      }}
    >
      <div
        className={
          'app ' +
          (p.compact ? 'compact ' : '') +
          (p.motion ? '' : 'still ') +
          p.theme +
          ' ' +
          p.accent
        }
        style={{ zoom: p.scale / 100 }}
      >
        <aside>
          <div className="brandBox">
            <Logo />
          </div>
          <nav>
            <small>Monitor</small>
            {[0, 1, 2].map(navItem)}
            <small>Investigate</small>
            {[3, 7, 8].map(navItem)}
            <small>Manage</small>
            {[4, 5, 6].map(navItem)}
          </nav>
          <div className="sidebarEnd">
            <ServiceHealth data={data} offline={offline} />
            <button
              className="profile"
              title="Workspace settings"
              onClick={() => go(6)}
            >
              <b className="avatar">{u.name.slice(0, 2).toUpperCase()}</b>
              <span>
                {u.name}
                <small>
                  {u.guest ? 'Guest session' : 'Registered account'}
                </small>
              </span>
              <Settings size={17} />
            </button>
          </div>
        </aside>
        <div className="workspace">
          <header>
            <button
              className="icon desktop"
              title="Toggle sidebar"
              onClick={() => setPrefs({ ...p, compact: !p.compact })}
            >
              <PanelLeft />
            </button>
            <div className="crumb">
              <span>Workspace</span>
              <ChevronRight />
              {nav[page][0]}
            </div>
            <div className="topActions">
              <button
                className="search"
                aria-label="Search workspace"
                title="Search workspace (/)"
                aria-keyshortcuts="Control+k Meta+k /"
                onClick={() => open('search')}
              >
                <Search />
                <span>Search workspace</span>
                <kbd>{/Mac/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd>
              </button>
              <button
                className="sim"
                data-offline={offline}
                title="Open live monitor"
                onClick={() => go(1)}
              >
                <i className="dot" />
                {offline
                  ? 'Offline'
                  : stream.live?.scoring
                    ? 'Analyzing'
                    : stream.live?.replay
                      ? stream.playback.rate === 'Instant'
                        ? 'Importing'
                        : 'Replaying'
                      : stream.live
                        ? 'Monitoring'
                        : modeName(u.prefs.mode)}
              </button>
              <button
                className="icon bell"
                aria-label="Notifications"
                onClick={() => {
                  seen(newest?.id || 0)
                  open('notifications')
                }}
              >
                <Bell />
                {newest?.id > read && <i />}
              </button>
            </div>
          </header>
          <main key={page + '-' + arg} data-page={page}>
            <div className="titlebar">
              <h1>{page ? nav[page][0] : 'Security overview'}</h1>
              <div className="inline tools">
                {[0, 1, 2, 7].includes(page) && picker}
                {page === 0 && (
                  <Btn onClick={() => go(5)}>
                    <Download />
                    Reports
                  </Btn>
                )}
                {[0, 1].includes(page) &&
                  (stream.live ? (
                    <Btn onClick={stream.stop}>
                      <Pause />
                      {stream.live.replay
                        ? stream.playback.rate === 'Instant'
                          ? 'Stop import'
                          : 'Stop replay'
                        : 'Stop monitoring'}
                    </Btn>
                  ) : (
                    <Btn primary onClick={() => open('import')}>
                      <Plus />
                      Add logs
                    </Btn>
                  ))}
                {page === 4 && (
                  <Btn primary onClick={() => edit(null)}>
                    <Plus />
                    New rule
                  </Btn>
                )}
                {page === 3 && (
                  <Btn onClick={() => go(2)}>
                    <ArrowLeft />
                    Back to alerts
                  </Btn>
                )}
              </div>
            </div>
            <ReplayBar />
            {page === 0 && <Overview />}
            {page === 1 && <Monitor initialQuery={arg} />}
            {page === 2 && <Alerts only={arg} />}
            {page === 3 && (
              <Forensics
                {...{ row: scope, analysis, busy, analyze, setAnalysis }}
              />
            )}
            {page === 4 && <Rules edit={edit} />}
            {page === 5 && (
              <Reports
                viewReport={(r) =>
                  run(async () => {
                    const a = await api('reports/' + r.id)
                    scopeSet(null)
                    setAnalysis({ ...a, report: r.id })
                    go(3)
                  })
                }
              />
            )}
            {page === 6 && <SettingsPanel />}
            {page === 7 && <Intel initial={arg} />}
            {page === 8 && <Performance picker={picker} />}
            <footer>
              AI LAD 2.0 <span>·</span> {modes[p.mode].name} <span>·</span>{' '}
              {period === -1
                ? 'Latest import · replayed in file order'
                : 'Time filters use local ingestion'}
            </footer>
          </main>
        </div>
        {modal === 'clear' && (
          <Modal
            title="Clear all logs and alerts?"
            close={clearing ? () => {} : close}
          >
            <div className="modalBody form">
              <p>
                This permanently removes{' '}
                <strong>{format(data.workspace_totals.logs)} logs</strong> and{' '}
                <strong>{format(data.workspace_totals.alerts)} alerts</strong>{' '}
                from this account across all time periods. It also stops
                monitoring and removes analyst feedback, investigation notes,
                priorities and repeat-event counters.
              </p>
              <p>
                Saved reports may still contain log excerpts. Reports, audit
                history, settings, rules and the blocklist will stay.
              </p>
              <div className="inline between">
                <Btn disabled={clearing} onClick={close}>
                  Cancel
                </Btn>
                <button
                  disabled={clearing}
                  className="btn confirmClear"
                  onClick={clearLogs}
                >
                  {clearing ? 'Clearing…' : 'Clear permanently'}
                </button>
              </div>
            </div>
          </Modal>
        )}
        {modal === 'detail' && (
          <Modal title="Event details" type="detail" close={close}>
            <Details key={selected.id} row={selected} />
          </Modal>
        )}
        {modal === 'chart' && (
          <Modal title="Log activity" type="bigModal" close={close}>
            <div className="scaleBar">
              {picker}
              <span>{format(data.metrics.total)} logs</span>
            </div>
            <ActivityPlot expanded data={data} />
          </Modal>
        )}
        {modal === 'map' && (
          <Modal title="Threat origins" type="bigModal" close={close}>
            <Origins locations={data.locations} motion={p.motion} expanded />
            <div className="panelFoot">
              Approximate country centers for public IPs only. Drag to rotate or
              choose a country.
            </div>
          </Modal>
        )}
        {modal === 'rule' && (
          <Modal
            title={editing ? 'Edit response rule' : 'New response rule'}
            close={close}
          >
            <RuleEditor rule={editing} />
          </Modal>
        )}
        {(modal === 'import' || modal === 'demo') && (
          <Modal title="Add logs" close={close} type="importDialog">
            <ImportLogs demo={modal === 'demo'} />
          </Modal>
        )}
        {modal === 'search' && (
          <Modal title="Search workspace" close={close}>
            <SearchBox />
          </Modal>
        )}
        {modal === 'notifications' && (
          <Modal title="Open alerts" close={close}>
            <div className="searchBody">
              {data.notifications.map((r) => (
                <button key={r.id} className="option" onClick={() => pick(r)}>
                  <ShieldAlert className={r.severity} />
                  <span>
                    {titleOf(r)}
                    <small>
                      {r.source} · {ago(r.ts)}
                    </small>
                  </span>
                  <ChevronRight />
                </button>
              ))}
              {!newest && <Blank>No open alerts</Blank>}
              <Btn onClick={() => go(2, true)}>
                All open alerts
                <ArrowRight />
              </Btn>
            </div>
          </Modal>
        )}
        {recovery && (
          <Modal title="Save your recovery code" close={() => {}}>
            <div className="modalBody form">
              <p>
                Store this one-time code somewhere private. You’ll need it to
                reset your password without email.
              </p>
              <code>{recovery}</code>
              <Btn primary onClick={() => setRecovery('')}>
                I saved the code
              </Btn>
            </div>
          </Modal>
        )}
      </div>
    </Workspace.Provider>
  )
}

function App() {
  const [data, set] = useState(null),
    [loading, L] = useState(true),
    [toast, T] = useState(''),
    [version, V] = useState(0),
    [range, setRange] = useState(1),
    [offline, fail] = useState(false),
    [recovery, setRecovery] = useState('')
  const request = useRef(0),
    syncing = useRef(false),
    lastSync = useRef(-Infinity),
    timer = useRef()
  const notify = (message) => {
    clearTimeout(timer.current)
    T(message)
    timer.current = setTimeout(() => T(''), 5800)
  }
  useEffect(() => {
    const types = ['pointerdown', 'keydown', 'wheel', 'touchstart']
    for (const type of types)
      window.addEventListener(type, recordActivity, { passive: true })
    return () => {
      for (const type of types) window.removeEventListener(type, recordActivity)
    }
  }, [])
  const current = useRef(range)
  current.current = range
  const refresh = async (reason) => {
    // Keep manual actions, range changes and the final import refresh immediate.
    // Stream progress renders locally between these more expensive snapshots.
    const started = performance.now()
    if (reason === 'stream' || reason === 'poll') {
      const interval = reason === 'stream' ? 1500 : 3000
      if (
        document.hidden ||
        syncing.current ||
        started - lastSync.current < interval
      )
        return
    }
    lastSync.current = started
    syncing.current = true
    const id = ++request.current
    try {
      const next = await api('state?period=' + periods[current.current])
      if (id === request.current) {
        set({
          ...next,
          startDemo: reason === 'demo' && next.user.guest,
          latency: Math.round(performance.now() - started),
        })
        V((v) => v + 1)
        fail(false)
      }
    } catch (e) {
      if (e.status === 429 || e.message === 'Session expired. Sign in again.')
        notify(e.message)
      else if (e.status !== 401 && id === request.current) fail(true)
    } finally {
      if (id === request.current) syncing.current = false
      L(false)
    }
  }
  useEffect(() => {
    const f = () => {
      request.current++
      syncing.current = false
      set(null)
      setRecovery('')
      setRange(1)
      fail(false)
    }
    window.addEventListener('signout', f)
    return () => window.removeEventListener('signout', f)
  }, [])
  useEffect(() => {
    if (location.protocol === 'file:') return
    refresh()
  }, [range])
  useEffect(() => {
    if (location.protocol === 'file:') return
    const poll = () => {
      if (!document.querySelector('.login') || offline) refresh('poll')
    }
    const t = setInterval(poll, 3500)
    document.addEventListener('visibilitychange', poll)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', poll)
    }
  }, [offline])
  if (location.protocol === 'file:')
    return (
      <div className="intro">
        <Logo />
        <h2>Open your local workspace</h2>
        <p>Start AI LAD with npm start, then connect to the local service.</p>
        <a className="btn primary" href="http://127.0.0.1:5486/">
          Open AI LAD
        </a>
      </div>
    )
  return (
    <>
      {loading ? (
        <div className="intro">Connecting to AI LAD…</div>
      ) : data ? (
        <Main
          key={data.user.id + ':' + data.user.epoch}
          {...{
            data,
            offline,
            refresh,
            notify,
            version,
            range,
            setRange,
            recovery,
            setRecovery,
          }}
        />
      ) : (
        <Auth {...{ refresh, recovery, setRecovery }} />
      )}
      {offline && (
        <div role="alert" className="toast">
          Connection lost. Check the local backend. Retrying…
        </div>
      )}
      {toast && (
        <div role="status" className="toast">
          <Info />
          {toast}
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
