import Papa from 'papaparse'
import React, { useEffect, useRef, useState } from 'react'
import {
  BrainCircuit,
  ListFilter,
  Layers,
  Check,
  Upload,
  RefreshCw,
  Download,
  Database,
  LoaderCircle,
  Plus,
  Monitor,
  ShieldCheck,
  Server,
  Award,
} from 'lucide-react'
import {
  api,
  modes,
  modeName,
  format,
  comparisonFile,
  categoryHint,
  download,
  date,
} from './data'
import { useApp, Card, Btn, Select, Modal } from './ui'

const entries = Object.entries(modes)
const icons = {
  heuristic_only: ListFilter,
  advanced: BrainCircuit,
  hybrid: Layers,
}
const categoryIcons = {
  system: Monitor,
  auth: ShieldCheck,
  application: Server,
}
const pct = (n) => (n == null ? '—' : (n * 100).toFixed(2) + '%')
const latency = (n) => (n == null ? '—' : n < 0.001 ? '<0.001' : n.toFixed(3))

export function ModeSelect({ compact = false }) {
  const { data, changeMode, changingMode, stream } = useApp()
  const mode = data.user.prefs.mode
  return (
    <label>
      Detection mode
      <select
        value={mode}
        onChange={(e) => changeMode(e.target.value)}
        disabled={changingMode || !!stream.live}
      >
        {entries.map(([key, m]) => (
          <option key={key} value={key}>
            {m.name}
          </option>
        ))}
      </select>
      {!compact && (
        <span className="perfHint">
          {stream.live
            ? 'Stop monitoring to switch modes.'
            : modes[mode].detail + '. Applies to new logs.'}
        </span>
      )}
    </label>
  )
}

function Modes() {
  const { data, changeMode, changingMode, stream } = useApp()
  return (
    <div className="perfModes" role="group" aria-label="Detection mode">
      {entries.map(([key, m]) => {
        const Icon = icons[key],
          active = key === data.user.prefs.mode
        return (
          <button
            className="panel"
            key={key}
            aria-pressed={active}
            style={{ '--tone': m.color }}
            onClick={() => changeMode(key)}
            disabled={changingMode || !!stream.live}
          >
            <span className="inline">
              <Icon size={19} />
              {m.name}
              {active && (
                <small className="push inline">
                  <Check size={13} /> Active
                </small>
              )}
            </span>
            <span className="perfHint">{m.detail}</span>
          </button>
        )
      })}
    </div>
  )
}

function exportResults(report) {
  const metrics = [
    'flagged',
    'behavioral',
    'rate',
    'accuracy',
    'precision',
    'recall',
    'f1',
    'fpr',
    'tp',
    'fp',
    'tn',
    'fn',
    'rare',
    'ms',
  ]
  const rows = report.categories.flatMap((group) =>
    entries.map(([key, m]) => [
      group.name,
      m.name,
      group.count,
      group.positives,
      group.training_rows,
      new Date(report.at * 1000).toISOString(),
      report.model,
      report.behavior,
      key === 'hybrid' ? report.custom_pair : '',
      group.leaders.includes(key),
      ...metrics.map((k) => group.results[key][k]),
    ]),
  )
  download(
    'ai-lad-categories.csv',
    Papa.unparse(
      [
        [
          'category',
          'mode',
          'logs',
          'positives',
          'training_overlap_rows',
          'tested_at',
          'model',
          'behavior',
          'custom_pair',
          'top_f1',
          ...metrics.slice(0, -1),
          'ms_per_log',
        ],
        ...rows,
      ],
      { escapeFormulae: true },
    ),
    'text/csv',
  )
}

function CategoryResults({
  report,
  selected,
  focus,
  inspect,
  privateRun = false,
}) {
  return (
    <>
      <div className="perfMeta">
        {privateRun ? 'Separate evaluation · ' : 'Local benchmark · '}
        {format(report.categories.reduce((n, g) => n + g.count, 0))} logs ·{' '}
        Behavior {report.behavior ? 'on' : 'off'} · {date(report.at)}
        {report.custom_pair && ' · Hybrid includes ' + report.custom_pair}
      </div>
      <div className="perfScroll">
        <table
          className="perfTable categoryTable"
          aria-label="Performance by category and mode"
        >
          <thead>
            <tr>
              <th>Category</th>
              <th>Mode</th>
              <th>Accuracy</th>
              <th>Precision</th>
              <th>Recall</th>
              <th>F1 score</th>
              <th title="False-positive rate">False positive rate</th>
              <th>ms / log</th>
            </tr>
          </thead>
          {report.categories.map((group) => {
            const Icon = categoryIcons[group.key] || Database
            return (
              <tbody key={group.key}>
                {entries.map(([key, m], index) => {
                  const r = group.results[key],
                    active = selected === group.key && focus === key
                  return (
                    <tr
                      key={key}
                      style={{ '--tone': m.color }}
                      aria-selected={active}
                      onClick={() => inspect(group.key, key)}
                    >
                      {index === 0 && (
                        <th
                          scope="rowgroup"
                          rowSpan={entries.length}
                          className="categoryTitle"
                        >
                          <div>
                            <Icon size={16} />
                            <strong>{group.name}</strong>
                          </div>
                          <small>
                            {format(group.count)} logs
                            {group.sources != null &&
                              ' · ' +
                                group.sources +
                                (group.sources === 1 ? ' source' : ' sources')}
                          </small>
                          {group.training_rows > 0 && (
                            <small className="overlap">
                              {group.training_rows === group.count
                                ? 'All used in training'
                                : format(group.training_rows) +
                                  ' used in training'}
                            </small>
                          )}
                        </th>
                      )}
                      <td className="categoryMode">
                        <button
                          aria-label={group.name + ' · ' + m.name}
                          aria-pressed={active}
                        >
                          <i />
                          {m.name}
                        </button>
                      </td>
                      <td>{pct(r.accuracy)}</td>
                      <td>{pct(r.precision)}</td>
                      <td>{pct(r.recall)}</td>
                      <td>
                        <span
                          className={
                            group.leaders.includes(key) ? 'leader' : ''
                          }
                        >
                          {group.leaders.includes(key) && (
                            <Award size={14} aria-label="Highest F1" />
                          )}
                          {pct(r.f1)}
                        </span>
                      </td>
                      <td>{pct(r.fpr)}</td>
                      <td>{latency(r.ms)}</td>
                    </tr>
                  )
                })}
              </tbody>
            )
          })}
        </table>
      </div>
      <div className="perfNote inline">
        <span className="inline">
          <Award size={15} /> Highest F1 per category, including ties
        </span>
        <span>
          {privateRun
            ? 'Excluded from the benchmark.'
            : 'Pooled counts include training data. Results may be optimistic.'}
        </span>
      </div>
    </>
  )
}

function Breakdown({ result, focus, choose }) {
  const [selectedCell, selectCell] = useState(null)
  const meanings = [
    'Labeled anomalies that raised an alert.',
    'Normal events that raised an alert.',
    'Labeled anomalies missed by the detector.',
    'Normal events that passed without an alert.',
  ]
  const r = result.results[focus]
  const labeled = result.positives != null
  const cells = labeled
    ? [
        ['True positives', format(r.tp), 'good'],
        ['False positives', format(r.fp), 'bad'],
        ['False negatives', format(r.fn), 'bad'],
        ['True negatives', format(r.tn), 'good'],
      ]
    : [
        ['Flagged', format(r.flagged)],
        ['Unflagged', format(result.count - r.flagged)],
      ]
  return (
    <Card
      title={labeled ? 'Confusion matrix' : 'Detection counts'}
      tools={
        <Select
          label="Inspect mode"
          value={modes[focus].name}
          options={entries.map(([, m]) => m.name)}
          change={(name) => choose(entries.find(([, m]) => m.name === name)[0])}
        />
      }
    >
      <div className="perfMeta">
        <strong>{result.name}</strong>
        {labeled && ' · ' + format(result.positives) + ' labeled anomalies'}
      </div>
      <div className="perfMatrix">
        {cells.map(([label, n, cls], i) =>
          labeled ? (
            <button
              key={label}
              className={cls}
              aria-pressed={selectedCell === i}
              onClick={() => selectCell(selectedCell === i ? null : i)}
            >
              {label}
              <strong>{n}</strong>
            </button>
          ) : (
            <div key={label}>
              {label}
              <strong>{n}</strong>
            </div>
          ),
        )}
      </div>
      <div className="perfNote inline">
        <span>
          {labeled ? 'Accuracy ' + pct(r.accuracy) : 'No ground truth'}{' '}
          {result.behavior && ' · ' + format(r.behavioral) + ' behavioral'}
        </span>
        {['advanced', 'hybrid'].includes(focus) && (
          <span>{format(r.rare)} added by rare outcome detection</span>
        )}
      </div>
      {labeled && (
        <div className="matrixGuide" aria-live="polite">
          {selectedCell === null
            ? 'Select a count to see what it means.'
            : meanings[selectedCell]}
        </div>
      )}
    </Card>
  )
}

function WorkspaceActivity({ picker }) {
  const { data, open, stream } = useApp()
  return (
    <Card title="Workspace activity" tools={picker}>
      {data.performance.length ? (
        <>
          <div className="perfScroll">
            <table className="perfTable">
              <thead>
                <tr>
                  <th>Mode</th>
                  <th>Logs</th>
                  <th>Alerts</th>
                  <th>Filtered</th>
                  <th>Rare</th>
                  <th>Behavior</th>
                  <th>ms / log</th>
                </tr>
              </thead>
              <tbody>
                {data.performance.map((r) => (
                  <tr key={r.mode}>
                    <td>{modeName(r.mode)}</td>
                    {[
                      r.processed,
                      r.alerts,
                      r.filtered,
                      r.rare,
                      r.behavioral,
                    ].map((n, i) => (
                      <td key={i}>{format(n)}</td>
                    ))}
                    <td>{latency(r.ms)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="perfNote">
            Behavior counts alerts with timing or behavioral evidence. Each
            event counts once in Alerts.
          </div>
        </>
      ) : (
        <div className="perfEmpty">
          <Database />
          <span>No timed logs in this period.</span>
          {!stream.live && (
            <Btn onClick={() => open('import')}>
              <Plus />
              Add logs
            </Btn>
          )}
        </div>
      )}
    </Card>
  )
}

function CheckLogs({ groups, close }) {
  const file = useRef(null),
    pending = useRef(null)
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [report, setReport] = useState(null)
  const [category, setCategory] = useState(''),
    [focus, choose] = useState('advanced')
  useEffect(() => {
    const escape = (e) => {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('keydown', escape)
      pending.current?.abort()
    }
  }, [close])
  async function run(upload) {
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setError('')
    setReport(null)
    try {
      const body = upload ? await comparisonFile(upload) : { source: 'recent' }
      if (upload) setCategory(categoryHint(body.lines, body.fields) || '')
      else setCategory('')
      const result = await api(
        'performance/compare',
        body,
        undefined,
        controller.signal,
      )
      if (!controller.signal.aborted) setReport(result)
    } catch (e) {
      if (!controller.signal.aborted) setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  const chosen = groups.find((g) => g.key === category)
  const group = report && {
    ...report,
    key: category,
    name: chosen?.name || 'Your logs',
    leaders: [],
  }
  if (group?.positives != null) {
    const best = Math.max(...entries.map(([key]) => group.results[key].f1 ?? 0))
    group.leaders = entries
      .filter(([key]) => best > 0 && group.results[key].f1 === best)
      .map(([key]) => key)
  }
  return (
    <Modal title="Check your logs" type="bigModal" close={close}>
      <div className="perf privateCheck">
        <p className="perfMeta">
          Use a CSV with message and label columns, or check recent logs for
          alert counts. This check leaves the benchmark and your workspace
          unchanged.
        </p>
        <div className="inline checkTools">
          <input
            hidden
            type="file"
            ref={file}
            accept=".csv"
            onChange={(e) => {
              const f = e.target.files[0]
              e.target.value = ''
              if (f) run(f)
            }}
          />
          <Btn primary disabled={busy} onClick={() => file.current.click()}>
            <Upload />
            Labeled CSV
          </Btn>
          <Btn disabled={busy} onClick={() => run(null)}>
            <Database />
            Latest source
          </Btn>
          {report && groups.length > 0 && (
            <Select
              label="Log category"
              options={['Choose category', ...groups.map((g) => g.name)]}
              value={chosen?.name || 'Choose category'}
              change={(v) =>
                setCategory(groups.find((g) => g.name === v)?.key || '')
              }
            />
          )}
          {report?.positives != null && (
            <Btn
              className="btn push"
              onClick={() => exportResults({ ...report, categories: [group] })}
            >
              <Download />
              Export check
            </Btn>
          )}
        </div>
        {busy && (
          <div className="perfEmpty" role="status">
            <LoaderCircle className="perfSpin" />
            Checking all modes…
            <Btn onClick={() => pending.current?.abort()}>Stop comparison</Btn>
          </div>
        )}
        {error && (
          <div className="perfEmpty" role="alert">
            {error}
          </div>
        )}
        {report?.positives != null && (
          <CategoryResults
            privateRun
            report={{ ...report, categories: [group] }}
            selected={category}
            focus={focus}
            inspect={(_, key) => choose(key)}
          />
        )}
        {report && <Breakdown result={group} focus={focus} choose={choose} />}
      </div>
    </Modal>
  )
}

export function Performance({ picker }) {
  const { data, stream } = useApp()
  const prefs = data.user.prefs
  const [report, setReport] = useState(null),
    [groups, setGroups] = useState([]),
    [busy, setBusy] = useState(true),
    [error, setError] = useState('')
  const [selected, select] = useState('system'),
    [focus, choose] = useState(prefs.mode),
    [checking, check] = useState(false)
  const pending = useRef(null)
  useEffect(() => choose(prefs.mode), [prefs.mode])
  const closeCheck = React.useCallback(() => check(false), [])
  async function load(refresh = false) {
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    const { signal } = controller
    setBusy(true)
    setError('')
    try {
      const path = 'performance/categories'
      let snapshot =
        refresh && report ? null : await api(path, undefined, undefined, signal)
      if (signal.aborted) return
      if (snapshot?.available_groups) {
        setGroups(snapshot.available_groups)
        setReport(null)
        return
      }
      setGroups([])
      if (!snapshot?.categories.length)
        snapshot = await api(path, {}, undefined, signal)
      if (!signal.aborted) setReport(snapshot)
    } catch (e) {
      if (pending.current === controller)
        setError(signal.aborted ? 'Comparison stopped.' : e.message)
    } finally {
      if (pending.current === controller) setBusy(false)
    }
  }
  useEffect(() => {
    setReport(null)
    load()
    return () => {
      pending.current?.abort()
      pending.current = null
    }
  }, [prefs.behavior, prefs.model])
  const category = report?.categories.find((g) => g.key === selected)
  return (
    <div className="stack perf">
      <div>
        <p className="perfModesLabel">
          {stream.live
            ? 'Stop monitoring to change detection mode.'
            : 'Choose a detection mode for new logs'}
        </p>
        <Modes />
      </div>
      <Card
        title="Mode comparison"
        tools={
          <>
            <Btn disabled={busy} onClick={() => check(true)}>
              <Upload />
              Check logs
            </Btn>
            <Btn disabled={!report} onClick={() => exportResults(report)}>
              <Download />
              Export CSV
            </Btn>
            {busy ? (
              <Btn onClick={() => pending.current?.abort()}>
                Stop comparison
              </Btn>
            ) : (
              <Btn primary onClick={() => load(true)}>
                <RefreshCw />
                Run comparison
              </Btn>
            )}
          </>
        }
      >
        {busy && (
          <div role="status" className="perfBusy inline">
            <LoaderCircle className="perfSpin" size={15} />
            Scoring three categories in all modes…
          </div>
        )}
        {!busy && !error && groups.length > 0 && (
          <div role="status" className="perfBusy">
            Local benchmark files are missing. Choose Check logs to compare all
            three modes on your latest import or a labeled CSV.
          </div>
        )}
        {error && (
          <div role="alert" className="perfBusy">
            {error} {report && 'Showing the last completed run.'}
          </div>
        )}
        {report && (
          <CategoryResults
            report={report}
            selected={selected}
            focus={focus}
            inspect={(key, mode) => {
              select(key)
              choose(mode)
            }}
          />
        )}
      </Card>
      <div className={category ? 'perfBottom' : ''}>
        {category && (
          <Breakdown
            result={{ ...category, behavior: report.behavior }}
            focus={focus}
            choose={choose}
          />
        )}
        <WorkspaceActivity picker={picker} />
      </div>
      {checking && (
        <CheckLogs groups={report?.categories || groups} close={closeCheck} />
      )}
    </div>
  )
}
