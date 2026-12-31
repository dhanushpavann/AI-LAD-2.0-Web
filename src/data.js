import Papa from 'papaparse'
export const ranges = [
  'Last hour',
  'Last 24 hours',
  'Last 7 days',
  'All time',
  'Latest import',
]
export const periods = [3600, 86400, 604800, 0, -1]
export const colors = {
  violet: '#a18aff',
  pink: '#ff647e',
  amber: '#f8b659',
  mint: '#36d4bc',
  blue: '#61acff',
}
export const severity = ['Critical', 'Error', 'Warn', 'Info']
export const statusList = ['New', 'In review', 'Acknowledged', 'Resolved']
export const providerLabel = (provider) =>
  provider === 'OpenRouter' ? 'Cloud AI' : provider
// Format detector-owned text only. Preserve raw events and identifiers in exports.
export const detectorText = (text) =>
  typeof text === 'string'
    ? text
        .replace(/\bV7\.3 rare\b/g, 'Rare outcome')
        .replace(/\bV8 activity\b/g, 'Activity model')
        .replace(/\bV8\b/g, 'Advanced ML')
    : undefined
export const format = (n) => n.toLocaleString('en-US')
export const date = (t) => new Date(t * 1000).toLocaleString()
export const ago = (t) => {
  let s = Math.max(0, Math.floor(Date.now() / 1000 - t))
  return s < 60
    ? s + 's ago'
    : s < 3600
      ? Math.floor(s / 60) + 'm ago'
      : s < 86400
        ? Math.floor(s / 3600) + 'h ago'
        : Math.floor(s / 86400) + 'd ago'
}
export function download(name, content, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([content], { type })),
    a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
let lastInteraction = false
export function recordActivity() {
  lastInteraction = true
}
export async function api(path, body, method, signal) {
  const active = lastInteraction && path.startsWith('state?')
  if (active) lastInteraction = false
  const res = await fetch('/api/' + path, {
    signal,
    method: method || (body === undefined ? 'GET' : 'POST'),
    headers: {
      'Content-Type': 'application/json',
      'X-LAD': '1',
      ...(active && { 'X-LAD-Activity': '1' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (res.status === 401) window.dispatchEvent(new Event('signout'))
  if (!res.ok) {
    const error = Error(
      detectorText((await res.json().catch(() => null))?.detail) ||
        'Service unavailable. Check the local backend.',
    )
    error.status = res.status
    throw error
  }
  return res.json()
}
export const params = (obj) => new URLSearchParams(obj).toString()
// Only explicit event metadata travels beside the unmodified message.
function csvContext(columns) {
  const indexes = (keys) =>
    keys
      .split(' ')
      .map((k) => columns.indexOf(k))
      .filter((i) => i >= 0)
  const times = indexes(
    '@timestamp timestamp timestamp_dt timestamp_normalized event_time datetime eventtime ts',
  )
  const day = columns.indexOf('date'),
    time = columns.indexOf('time')
  const keys = Object.entries({
    user: 'user username user_name userid user_id user.name account principal actor',
    ip: 'source_ip src_ip srcip client_ip remote_addr source.ip ip_address ip',
    host: 'hostname host.name host device server node',
    country: 'country source.geo.country_iso_code country_code src_country',
    action: 'event.action event_type action operation',
    outcome: 'event.outcome outcome result status',
    size: 'bytes_sent bytes_out transfer_bytes bytes_transferred network.bytes bytes',
    path: 'file.path file_path filepath path',
  })
    .map(([key, names]) => [key, indexes(names)])
    .filter(([, idx]) => idx.length)
  return {
    dated: !!times.length || day >= 0 || time >= 0,
    add(row, stamps, fields) {
      const value = (idx) => idx.map((i) => row[i]?.trim()).find(Boolean)
      const rawTime =
        value(times) || [row[day], row[time]].filter(Boolean).join(' ')
      stamps?.push(rawTime?.trim().slice(0, 100) || null)
      if (fields) {
        const meta = {}
        for (const [key, idx] of keys) {
          const v = value(idx)
          if (v) meta[key] = v.slice(0, 256)
        }
        fields.push(Object.keys(meta).length ? meta : null)
      }
    },
  }
}

export function linesOf(text, name = '', stamps = null, fields = null) {
  if (text.includes('\0')) throw Error('Choose a UTF-8 text log or CSV.')
  if (/\.csv$/i.test(name)) {
    const parsed = Papa.parse(text.trim(), { skipEmptyLines: 'greedy' })
    const [headers, ...rows] = parsed.data
    const col = headers?.findIndex((h) =>
      /^(content|message|log_line|raw_log|log|text|line|raw)$/i.test(h.trim()),
    )
    const columns = (headers || []).map((h) => h.trim().toLowerCase())
    const context = csvContext(columns)
    if (col >= 0 || context.dated) {
      const lines = []
      for (const row of rows) {
        const line = col >= 0 ? row[col] : Papa.unparse([row])
        if (!line?.trim()) continue
        lines.push(line)
        context.add(row, stamps, fields)
      }
      return lines
    }
  }
  return text.split(/\r?\n/).filter((l) => l.trim())
}
export function bounds(from, to) {
  const obj = {}
  if (from) obj.start = new Date(from + 'T00:00:00').getTime() / 1000
  if (to) {
    const d = new Date(to + 'T00:00:00')
    d.setDate(d.getDate() + 1)
    obj.end = d.getTime() / 1000
  }
  return obj
}
export const reportUrl = (id) => '/api/reports/' + id
export const titleOf = (r) =>
  (r.behavior_kind
    ? r.behavior_kind + ' · '
    : r.keyword
      ? r.keyword + ' · '
      : r.ml
        ? 'Model anomaly · '
        : '') + r.raw.slice(0, 86)

export function streamParser(sse) {
  let pending = '',
    parts = []
  return (chunk, end = false) => {
    const lines = (pending + chunk).split(/\r?\n/)
    pending = end ? '' : lines.pop()
    if (pending.length > 65536)
      throw Error('Stream lines exceed 64K characters.')
    if (!sse) return lines.filter((l) => l.trim())
    const out = []
    for (const l of lines) {
      if (l.startsWith('data:')) parts.push(l.slice(5).replace(/^ /, ''))
      if (!l && parts.length) {
        const data = parts.join('\n')
        if (data.trim()) out.push(data)
        parts = []
      }
    }
    return out
  }
}

export const modes = {
  advanced: {
    name: 'Advanced ML',
    detail: 'Activity patterns and rare events',
    color: colors.mint,
  },
  heuristic_only: {
    name: 'Rule-based',
    detail: 'Context-aware event rules',
    color: colors.amber,
  },
  hybrid: {
    name: 'Hybrid',
    detail: 'Advanced ML and context rules',
    color: colors.violet,
  },
}
export const modeName = (mode) =>
  modes[mode]?.name || (mode === 'ml_only' ? 'Legacy ML' : mode)
export const usesAdvanced = (mode) => ['advanced', 'hybrid'].includes(mode)

export async function comparisonFile(file) {
  if (file.size > 50000000) throw Error('Select a CSV under 50 MB.')
  const { data, errors } = Papa.parse((await file.text()).trim(), {
    skipEmptyLines: 'greedy',
  })
  if (errors.length)
    throw Error('Could not read the CSV. Check delimiters and quotes.')
  const [header, ...rows] = data
  const columns = (header || []).map((h) => h.trim().toLowerCase())
  const find = (names) =>
    names.map((n) => columns.indexOf(n)).find((i) => i >= 0)
  const text = find([
    'content',
    'message',
    'log_line',
    'raw_log',
    'log',
    'text',
    'line',
    'raw',
  ])
  const label = find([
    'anomalylabel',
    'anomaly_label',
    'is_anomaly',
    'anomaly',
    'ground_truth',
    'target',
    'y_true',
    'label',
  ])
  if (text == null || label == null)
    throw Error(
      'Use a Content or Message column and a binary AnomalyLabel or Label column.',
    )
  if (!rows.length || rows.length > 50000)
    throw Error('Choose a CSV with 1–50,000 log rows.')
  const lines = [],
    labels = [],
    stamps = [],
    fields = [],
    context = csvContext(columns)
  let length = 0
  for (const [i, row] of rows.entries()) {
    const message = row[text]?.trim(),
      value = row[label]?.trim().toLowerCase()
    if (!message || message.length > 65536)
      throw Error('Check the message on CSV row ' + (i + 2) + '.')
    if (
      [
        '1',
        'true',
        'yes',
        'anomaly',
        'anomalous',
        'attack',
        'malicious',
        'positive',
      ].includes(value)
    )
      labels.push(true)
    else if (
      ['0', 'false', 'no', 'normal', 'benign', 'negative'].includes(value)
    )
      labels.push(false)
    else throw Error('Use 0 or 1 labels. Check CSV row ' + (i + 2) + '.')
    context.add(row, stamps, fields)
    lines.push(message)
    length += message.length
  }
  if (length > 8000000)
    throw Error('Choose a smaller CSV with up to 8 million message characters.')
  return { source: 'csv', name: file.name, lines, labels, stamps, fields }
}

// A UI hint only. Never use a file name, a target label or this suggestion to score an event.
export function categoryHint(lines, fields = []) {
  const markers = {
    auth: /\b(?:sshd|pam[_\w]*|auth(?:entication)?|login|logon|sign[ -]?in|password|publickey|sudo|kerberos|invalid user|account locked|462[45])\b/i,
    system:
      /\b(?:kernel|systemd|windows update|winlogon|android|zygote|binder|activitymanager|dhclient|udev|syslogd|launchd|com\.apple|cbs|dmesg|ntfs|selinux|system server)\b/i,
    application:
      /\b(?:exception|dfsclient|hdfs|zookeeper|hadoop|spark|mysql|postgres|nginx|proxy|apache|container|kubelet|openstack|httpd|servlet|taskattempt|upstream|java\.\w+|service unavailable)\b/i,
  }
  const votes = { auth: 0, system: 0, application: 0 }
  for (
    let i = 0;
    i < lines.length;
    i += Math.max(1, Math.ceil(lines.length / 200))
  ) {
    const text = (fields?.[i]?.action || '') + ' ' + lines[i].slice(0, 1024)
    for (const [key, pattern] of Object.entries(markers)) {
      if (pattern.test(text)) {
        votes[key]++
        break
      }
    }
  }
  const ranked = Object.keys(votes).sort((a, b) => votes[b] - votes[a])
  return votes[ranked[0]] > votes[ranked[1]] ? ranked[0] : null
}
