import React, { useState, useEffect } from 'react'

import {
  ChevronRight,
  Search,
  Download,
  X,
  Check,
  FileText,
  ScanSearch,
  Info,
  LoaderCircle,
} from 'lucide-react'

import {
  format,
  api,
  params,
  severity,
  date,
  linesOf,
  bounds,
  reportUrl,
  providerLabel,
  detectorText,
} from './data'
import { Origins } from './Visuals'
import {
  useApp,
  Select,
  Picker,
  Severity,
  Card,
  Blank,
  Btn,
  Input,
  Dates,
} from './ui'

export function Forensics({ row, analysis, analyze, busy, setAnalysis }) {
  const { data, go, run } = useApp()
  const [source, S] = useState(row ? 'Selected event' : 'Log history'),
    [file, F] = useState(null),
    [from, A] = useState(''),
    [to, B] = useState(''),
    [limit, L] = useState(100),
    [preferred, P] = useState(''),
    [failure, setFailure] = useState(''),
    [tab, T] = useState('Summary'),
    [filter, H] = useState('')
  const provider = data.providers.includes(preferred)
    ? preferred
    : data.providers[0] || ''
  const single = source === 'Selected event'
  const count = single ? 1 : Math.min(20, Number(limit) || 1)
  const excerpts = single
    ? 'only the selected log excerpt'
    : count === 1
      ? 'one log excerpt'
      : `up to ${count} log excerpts`
  const history = data.reports.filter((r) => r.title.startsWith('Forensics'))
  const change = (r) => {
    setFailure('')
    T('Summary')
    H('')
    setAnalysis(r)
  }
  const submit = async (e) => {
    e.preventDefault()
    const localRetry = e.nativeEvent.submitter?.name === 'retryLocal'
    const engine = localRetry ? 'Local Qwen' : provider
    const cloud = engine === 'OpenRouter'
    if (
      cloud &&
      !confirm(
        `Send ${excerpts} and detector details to OpenRouter? Common secrets and identifiers are masked, but sensitive details can remain. Provider charges may apply.`,
      )
    )
      return
    if (localRetry) P(engine)
    change(null)
    await analyze(async () => {
      if (source === 'Local file' && file.size > 50000000)
        throw Error('Use a file under 50 MB.')
      const stamps = [],
        fields = []
      return api('investigate', {
        provider: engine,
        limit: single ? 1 : Number(limit),
        consent: cloud,
        ...(single
          ? { log_id: row.id }
          : source === 'Local file'
            ? {
                lines: linesOf(
                  await file.text(),
                  file.name,
                  stamps,
                  fields,
                ).slice(-Number(limit)),
                stamps: stamps.length ? stamps.slice(-Number(limit)) : null,
                fields: fields.length ? fields.slice(-Number(limit)) : null,
              }
            : bounds(from, to)),
      })
    }).catch((error) => setFailure(error.message))
  }
  const a = analysis
  return (
    <div className="two">
      <div className="stack">
        <Card title="Investigation scope">
          <form
            id="investigation"
            className="form pad"
            onSubmit={submit}
            onChange={() => setFailure('')}
          >
            <Picker
              label="Source"
              value={source}
              options={[
                ...(row ? ['Selected event'] : []),
                'Log history',
                'Local file',
              ]}
              change={S}
              disabled={busy}
            />
            {single ? (
              <div className="evidence">
                #{row.id}
                <code>{row.raw}</code>
              </div>
            ) : (
              <>
                {source === 'Local file' ? (
                  <Input
                    required
                    label="Choose log file"
                    type="file"
                    onChange={(e) => F(e.target.files[0])}
                  />
                ) : (
                  <Dates from={from} to={to} setFrom={A} setTo={B} />
                )}
                <Input
                  type="number"
                  label="Latest lines"
                  min={1}
                  max={5000}
                  required
                  value={limit}
                  onChange={(e) => L(e.target.value)}
                />
              </>
            )}
            {provider && (
              <Picker
                label="Analysis engine"
                value={provider}
                options={data.providers}
                optionLabel={providerLabel}
                change={P}
                disabled={busy}
              />
            )}
            <p>
              {provider === 'Local Qwen'
                ? `Local Qwen reviews ${excerpts} on this Mac.`
                : provider
                  ? `Cloud AI sends ${excerpts} and detector details after you confirm. Common secrets and identifiers are masked.`
                  : data.user.guest
                    ? data.hosted ? null : 'Local Qwen is unavailable.'
                    : data.hosted
                      ? 'Cloud AI is unavailable on this server.'
                      : 'No analysis engine is available. See Settings for setup instructions.'}
              {!!data.user.guest && (
                <>
                  {(!data.hosted || provider) && <br />}
                  Create an account or sign in to use <strong>Cloud AI</strong>.
                </>
              )}
            </p>
            <button className="btn primary" disabled={busy || !provider}>
              <ScanSearch />
              {busy ? 'Analyzing…' : 'Run analysis'}
            </button>
          </form>
        </Card>
        <Card title="Analysis history" cls="sideItems">
          {history.map((item) => (
            <button
              key={item.id}
              className={item.id === a?.report ? 'selected' : ''}
              onClick={() =>
                run(async () =>
                  change({
                    ...(await api('reports/' + item.id)),
                    report: item.id,
                  }),
                )
              }
            >
              <div>
                <b>{item.title.slice(12)}</b>
                <small>{date(item.ts)}</small>
              </div>
              <ChevronRight />
            </button>
          ))}
          {!history.length && <Blank>No saved analyses</Blank>}
        </Card>
      </div>
      <Card
        title="Forensic analysis"
        cls="report"
        tools={
          <span className="chip">
            {busy
              ? 'Running'
              : failure
                ? 'Failed'
                : providerLabel(a?.provider) || 'Ready'}
          </span>
        }
      >
        {busy ? (
          <div className="loading">
            <LoaderCircle className="spin" />
            Analyzing your evidence…
          </div>
        ) : failure ? (
          <div className="intro">
            <Info />
            <h2>Analysis unavailable</h2>
            <p role="alert">{failure}</p>
            {provider === 'OpenRouter' &&
              data.providers.includes('Local Qwen') && (
                <button
                  className="btn"
                  type="submit"
                  form="investigation"
                  name="retryLocal"
                >
                  Analyze with Local Qwen
                </button>
              )}
          </div>
        ) : !a ? (
          <div className="intro">
            <ScanSearch />
            <h2>Start an investigation</h2>
            <p>
              Choose a source and run analysis, or open an alert to review one
              event. Findings are saved in Reports.
            </p>
            <Btn onClick={() => go(2)}>Browse alerts</Btn>
          </div>
        ) : (
          <div className="reportContent">
            <div className="inline">
              <Severity value={a.severity} />
              <span>{a.source}</span>
              <small className="push">{date(a.ts)}</small>
            </div>
            <h2>
              {format(a.alerts)} {a.alerts === 1 ? 'alert' : 'alerts'} across{' '}
              {format(a.total)} {a.total === 1 ? 'log' : 'logs'}
            </h2>
            <div className="inline wrapButtons tabs">
              {['Summary', 'Evidence', 'Traffic'].map((t) => (
                <Btn aria-pressed={tab === t} key={t} onClick={() => T(t)}>
                  {t}
                </Btn>
              ))}
            </div>
            {tab === 'Summary' ? (
              <>
                <div className="result">
                  <h4>Detector evidence</h4>
                  <div className="note">
                    {detectorText(a.findings)} · {a.evidence.length}{' '}
                    {a.evidence.length === 1 ? 'excerpt' : 'excerpts'} reviewed
                    by AI
                  </div>
                  <h4>AI review and suggested checks</h4>
                  <p className="prose">
                    {a.summary
                      .split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g)
                      .map((s, i) =>
                        s.startsWith('**') ? (
                          <strong key={i}>{s.slice(2, -2)}</strong>
                        ) : s.startsWith('`') ? (
                          <span className="mono" key={i}>
                            {s.slice(1, -1)}
                          </span>
                        ) : (
                          s
                        ),
                      )}
                  </p>
                  <div className="safe">
                    <Info />
                    {a.model} · Check suggestions against the evidence.
                  </div>
                </div>
                <div className="inline wrapButtons">
                  <Btn
                    onClick={() =>
                      run(
                        () =>
                          navigator.clipboard.writeText(
                            a.findings + '\n' + a.summary,
                          ),
                        'Summary copied',
                      )
                    }
                  >
                    Copy summary
                  </Btn>
                  <a className="btn" href={reportUrl(a.report)}>
                    <Download />
                    JSON
                  </a>
                  {row?.alert === 1 && a.source === 'Log #' + row.id && (
                    <Btn
                      onClick={() =>
                        run(
                          () =>
                            api('alerts/' + row.id + '?status=Resolved', {}),
                          'Alert resolved',
                        )
                      }
                    >
                      Mark resolved
                    </Btn>
                  )}
                </div>
              </>
            ) : tab === 'Evidence' ? (
              <>
                <Select
                  label="Filter evidence"
                  value={filter || 'All levels'}
                  options={['All levels', ...severity]}
                  change={(v) => H(v === 'All levels' ? '' : v)}
                />
                {a.evidence
                  .filter((e) => !filter || filter === e.severity)
                  .map((e) => (
                    <div key={e.id} className="evidence">
                      <div className="inline">
                        <Severity value={e.severity} />#{e.id} {e.keyword}{' '}
                        {e.engine && e.engine !== 'None'
                          ? '· ' + detectorText(e.engine)
                          : e.ml
                            ? '· Isolation Forest'
                            : ''}
                      </div>
                      <p>{detectorText(e.reason)}</p>
                      <code>{e.message}</code>
                    </div>
                  ))}
              </>
            ) : (
              <>
                <h4>HTTP response codes</h4>
                {Object.keys(a.response_codes || {}).length ? (
                  <div className="bars">
                    {Object.entries(a.response_codes).map(([label, n]) => (
                      <div key={label}>
                        <span>{label}</span>
                        <div>
                          <i
                            style={{
                              width:
                                (100 * n) /
                                  Math.max(...Object.values(a.response_codes)) +
                                '%',
                            }}
                          />
                        </div>
                        <b>{n}</b>
                      </div>
                    ))}
                  </div>
                ) : (
                  <Blank>No HTTP response codes found</Blank>
                )}
                <h4>Top IPs</h4>
                {a.ips.map(([ip, n]) => (
                  <p key={ip}>
                    {ip} · {n}
                  </p>
                ))}
                {!a.ips.length && <Blank>No IPs found</Blank>}
                <h4>HTTP requests and response codes</h4>
                {a.traffic.map(([route, n]) => (
                  <code key={route}>
                    {route} · {n}
                  </code>
                ))}
                {!a.traffic.length && <Blank>No HTTP requests found</Blank>}
              </>
            )}
          </div>
        )}
      </Card>
    </div>
  )
}

export function Reports({ viewReport }) {
  const { data, run, period } = useApp()
  const [kind, K] = useState('Anomaly details'),
    [fmt, F] = useState('PDF'),
    [from, A] = useState(''),
    [to, B] = useState(''),
    [sort, S] = useState('Newest'),
    [busy, P] = useState(false)
  const generate = (e) => {
    e.preventDefault()
    P(true)
    run(async () => {
      const r = await api('reports', { kind, fmt, ...bounds(from, to) })
      window.location.href = reportUrl(r.id)
    }, 'Report saved').finally(() => P(false))
  }
  const items = [...data.reports].sort((a, b) =>
    sort === 'Newest'
      ? b.id - a.id
      : sort === 'Oldest'
        ? a.id - b.id
        : sort === 'Format'
          ? a.format.localeCompare(b.format)
          : a.title.localeCompare(b.title),
  )
  return (
    <div className="two">
      <Card title="Generate report">
        <form className="form pad" onSubmit={generate}>
          <Picker
            label="Report type"
            value={kind}
            options={[
              'Anomaly details',
              'Analyst feedback',
              'Executive summary',
              'Traffic logs',
              'User activity',
              'Security audit',
              'Blocklist',
            ]}
            change={K}
          />
          {kind !== 'Blocklist' && (
            <>
              <Dates from={from} to={to} setFrom={A} setTo={B} />
              <p>Filter by ingestion date. Leave blank for all records.</p>
            </>
          )}
          <Picker
            label="Format"
            value={fmt}
            options={['PDF', 'CSV', 'JSON']}
            change={F}
          />
          <button className="btn primary" disabled={busy}>
            <Download />
            {busy ? 'Generating…' : 'Generate and save'}
          </button>
        </form>
      </Card>
      <Card
        title="Report library"
        tools={
          <Select
            label="Sort"
            value={sort}
            change={S}
            options={['Newest', 'Oldest', 'Title', 'Format']}
          />
        }
      >
        {items.map((r) => (
          <div className="rule" key={r.id}>
            <span className="colorBox">
              <FileText />
            </span>
            <div className="ruleName">
              {r.title}
              <small>
                {r.format} · {date(r.ts)} · {(r.size / 1024).toFixed(1)} KB
              </small>
            </div>
            {r.title.startsWith('Forensics') && (
              <Btn onClick={() => viewReport(r)}>View</Btn>
            )}
            <a className="btn" href={reportUrl(r.id)} title="Download">
              <Download />
            </a>
            <button
              className="icon"
              aria-label="Delete report"
              onClick={() =>
                confirm('Delete this saved report?') &&
                run(
                  () => api('reports/' + r.id, undefined, 'DELETE'),
                  'Report deleted',
                )
              }
            >
              <X />
            </button>
          </div>
        ))}
        {!items.length && (
          <Blank>Generated reports and investigations appear here.</Blank>
        )}
      </Card>
    </div>
  )
}

export function Intel({ initial }) {
  const { data, open, run, go } = useApp()
  const [ip, I] = useState(initial || ''),
    [result, R] = useState(null),
    [mins, M] = useState(0)
  const lookup = () => run(async () => R(await api('ip?' + params({ ip }))))
  useEffect(() => {
    if (initial) lookup()
  }, [])
  const block = (value, remove = false) =>
    run(
      () =>
        api('block?' + params({ ip: value, remove, minutes: mins || 0 }), {}),
      'Blocklist updated',
    )
  const active = data.blocks.some((b) => b.ip === ip)
  return (
    <div className="stack">
      <div className="plots">
        <Card title="IP intelligence">
          <form
            className="form pad"
            onSubmit={(e) => {
              e.preventDefault()
              lookup()
            }}
          >
            <Input
              label="IPv4 or IPv6 address"
              value={ip}
              required
              onChange={(e) => {
                I(e.target.value)
                R(null)
              }}
            />
            <div className="inline wrapButtons">
              <button className="btn primary">
                <Search />
                Look up
              </button>
              <Btn onClick={() => go(1, ip)}>Search logs</Btn>
            </div>
            {result && (
              <div className="evidence">
                <b>{result.ip}</b>
                <p>
                  {result.country || 'Unknown country'} ·{' '}
                  {result.org || 'Network unavailable'}
                </p>
                <code>
                  {result.logs} logs · {result.alerts} alerts · {result.blocked}{' '}
                  filtered
                </code>
              </div>
            )}
            <div className="inline wrapButtons">
              <Input
                type="number"
                label="Minutes (0 for permanent)"
                min={0}
                max={525600}
                value={mins}
                onChange={(e) => M(e.target.value)}
              />
              <Btn disabled={!ip} onClick={() => block(ip, active)}>
                {active ? 'Unblock' : 'Block in app'}
              </Btn>
            </div>
            <p>
              Offline GeoIP estimates use country centers. The blocklist filters
              future logs within this account. It does not change your firewall.
            </p>
          </form>
        </Card>
        <Origins
          locations={data.locations}
          motion={data.user.prefs.motion}
          onExpand={() => open('map')}
        />
      </div>
      <Card
        title="Active blocklist"
        tools={
          <Btn
            disabled={!data.blocks.length}
            onClick={() =>
              run(async () => {
                const r = await api('reports', {
                  kind: 'Blocklist',
                  fmt: 'CSV',
                })
                window.location.href = reportUrl(r.id)
              })
            }
          >
            <Download />
            CSV
          </Btn>
        }
      >
        {data.blocks.map((b) => (
          <div className="rule" key={b.ip}>
            <div className="ruleName">
              {b.ip}
              <small>
                {b.reason} ·{' '}
                {b.until ? 'Expires ' + date(b.until) : 'Permanent'}
              </small>
            </div>
            <Btn onClick={() => block(b.ip, true)}>Unblock</Btn>
          </div>
        ))}
        {!data.blocks.length && <Blank>No active blocks</Blank>}
      </Card>
    </div>
  )
}
