import React, { useEffect, useRef, useState } from 'react'
import {
  Maximize2,
  Globe2,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { format } from './data'
const rad = Math.PI / 180
const coast = new Int16Array(
  Uint8Array.from(atob(__LAND__), (s) => s.charCodeAt(0)).buffer,
)
const vectors = []
function vec(lng, lat) {
  const a = lng * rad,
    b = lat * rad
  return [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)]
}
for (let i = 0; i < coast.length; i += 2)
  vectors.push(vec(coast[i] * 0.01, coast[i + 1] * 0.01))
function globeFrame(ctx, w, h, spin, time, expanded, locations, light, hero) {
  const pinVectors = locations.map((l) => vec(l[2], l[3]))
  const R = hero
      ? Math.min(w, h) * 0.39
      : Math.min(w * 0.418, h * (expanded ? 0.445 : 0.5)),
    ox = w * 0.5,
    oy = h * (hero || expanded ? 0.5 : 0.525)
  const phi = spin * rad,
    az = Math.cos(phi),
    bz = Math.sin(phi),
    bx = Math.sin(0.43),
    ax = Math.cos(0.43)
  const project = ([x, y, z]) => {
    const Z = x * bz + z * az
    return [
      ox + R * (x * az - z * bz),
      oy - R * (y * ax - Z * bx),
      y * bx + Z * ax,
    ]
  }
  ctx.clearRect(0, 0, w, h)
  const circle = (x, y, r, color) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  const bg = ctx.createRadialGradient(
    ox - R * 0.34,
    oy - R * 0.64,
    0,
    ox,
    oy,
    R,
  )
  const ocean = light
    ? ['#f9fcff', '#edf3fb', '#d8e7f9', '#f3f7fc']
    : hero
      ? ['#193e66', '#0d284a', '#09172c', '#173c63']
      : ['#173554', '#102539', '#0b1627', '#173054']
  ;[0, 0.56, 0.975, 1].forEach((t, i) => bg.addColorStop(t, ocean[i]))
  circle(ox, oy, R, bg)
  ctx.strokeStyle = light ? '#9dbadb' : '#6296c998'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.strokeStyle = light ? '#6f92bd4a' : '#76afe74a'
  ctx.lineWidth = 0.65
  ctx.beginPath()
  for (let i = -90; i < 180; i += 15) {
    for (const type of [0, 1]) {
      if (type === 1 && i >= 90) continue
      let move = true
      for (let a = -180; a <= 180; a += 3) {
        if (!type && Math.abs(a) > 90) continue
        const p = project(type ? vec(a, i) : vec(i, a))
        if (p[2] < 0) {
          move = true
          continue
        }
        if (move) ctx.moveTo(p[0], p[1])
        else ctx.lineTo(p[0], p[1])
        move = false
      }
    }
  }
  ctx.stroke()
  const layers = light
    ? ['#99b9d8', '#769fc9', '#4c79b1', '#2f609c']
    : ['#28537c', '#447bb4', '#669fd5', '#a2cefc']
  for (const v of vectors) {
    const [x, y, z] = project(v)
    if (z <= 0) continue
    const size = Math.max(1, R * (hero ? 0.012 : 0.015)) * (0.56 + 0.49 * z)
    ctx.fillStyle =
      layers[Math.max(0, Math.min(3, Math.floor(1.1 + z + 1.35 * v[1])))]
    ctx.fillRect(x - size * 0.5, y - size * 0.5, size, size)
  }
  if (hero) {
    ctx.save()
    ctx.translate(ox, oy)
    ctx.rotate(-0.36)
    ctx.scale(R, R)
    ctx.lineWidth = 1 / R
    ctx.beginPath()
    ctx.ellipse(0, 0, 1.42, 0.44, 0, -0.73, Math.PI + 0.73)
    ctx.strokeStyle = '#90bdf799'
    ctx.stroke()
    for (const a of [0.42, 2.85]) {
      const x = 1.42 * Math.cos(a),
        y = 0.44 * Math.sin(a)
      circle(x, y, 7 / R, '#6aaff436')
      circle(x, y, 3 / R, '#b1e1ff')
    }
    ctx.restore()
  }
  const pins = pinVectors.map(project)
  pins.forEach(([x, y, z], i) => {
    if (z < 0) return
    const tone = i === 0 ? '#ff665f' : '#ffb349',
      phase = (time / 1900 + i * 0.27) % 1
    circle(x, y, 7 + phase * 9, tone + '1c')
    ctx.globalAlpha = 1 - phase
    ctx.strokeStyle = tone
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.globalAlpha = 1
    circle(x, y, 5.6, tone + '66')
    circle(x, y, 3.6, tone)
    circle(x, y, 1.7, '#fff')
  })
  return pins
}
export function Globe({
  motion,
  expanded,
  focus = null,
  locations = [],
  hero = false,
  reset = 0,
}) {
  const [reduced, setReduced] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => setReduced(query.matches)
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])
  const animate = motion && !reduced
  const elapsed = useRef(0),
    draw = useRef(() => {})
  const canvas = useRef(null),
    spin = useRef(22),
    drag = useRef(null),
    pins = useRef([]),
    [hover, setHover] = useState(null)
  useEffect(() => {
    spin.current = !locations[focus] ? 22 : locations[focus][2]
    draw.current()
    setHover(null)
  }, [focus, reset, locations[focus]?.[2]])
  useEffect(() => {
    let raf,
      playing = true,
      t = elapsed.current,
      now = 0,
      w,
      h,
      dirty = true
    const el = canvas.current,
      c = el.getContext('2d')
    const requestDraw = () => {
      if (playing && raf == null) raf = requestAnimationFrame(loop)
    }
    draw.current = requestDraw
    const root = el.closest('.app')
    let light = !!root?.classList.contains('Light')
    const theme = new MutationObserver(() => {
      light = !!root?.classList.contains('Light')
      dirty = true
      requestDraw()
    })
    if (root)
      theme.observe(root, { attributes: true, attributeFilter: ['class'] })
    const resize = () => {
      const d = Math.min(
        2.5,
        Math.max(
          1,
          window.devicePixelRatio *
            (el.getBoundingClientRect().width / el.clientWidth || 1),
        ),
      )
      w = el.clientWidth
      h = el.clientHeight
      el.width = Math.ceil(w * d)
      el.height = Math.ceil(h * d)
      c.setTransform(d, 0, 0, d, 0, 0)
      dirty = true
      requestDraw()
    }
    const obs = new ResizeObserver(resize)
    obs.observe(el)
    resize()
    const io = new IntersectionObserver(([e]) => {
      playing = e.isIntersecting
      if (playing) requestDraw()
    })
    io.observe(el)
    let lastSpin = 999
    function loop(ms) {
      raf = null
      if (
        playing &&
        w &&
        h &&
        (dirty || spin.current !== lastSpin || (animate && ms - now > 40))
      ) {
        if (animate) {
          t += Math.min(65, ms - now)
          elapsed.current = t
          now = ms
        }
        lastSpin = spin.current
        const yaw =
          lastSpin +
          (drag.current || focus !== null ? 0 : 3.1 * Math.sin(t * 0.00038))
        pins.current = globeFrame(
          c,
          w,
          h,
          yaw,
          t,
          expanded,
          locations,
          light,
          hero,
        )
        dirty = false
      }
      if (animate) requestDraw()
    }
    return () => {
      draw.current = () => {}
      cancelAnimationFrame(raf)
      io.disconnect()
      obs.disconnect()
      theme.disconnect()
    }
  }, [animate, expanded, hero, focus, JSON.stringify(locations)])
  function move(e) {
    if (drag.current) {
      spin.current = drag.current.angle - (e.clientX - drag.current.x) * 0.39
      draw.current()
      setHover(null)
      return
    }
    const r = e.currentTarget.getBoundingClientRect()
    const i = pins.current.findIndex(
      ([x, y, z]) =>
        z > 0 &&
        Math.hypot(
          x - ((e.clientX - r.left) * e.currentTarget.clientWidth) / r.width,
          y - ((e.clientY - r.top) * e.currentTarget.clientHeight) / r.height,
        ) < 15,
    )
    setHover(i >= 0 ? i : null)
  }
  const rotate = (delta) => {
    spin.current += delta
    draw.current()
    setHover(null)
  }
  return (
    <div className="geo">
      <canvas
        ref={canvas}
        role="img"
        tabIndex={hero ? undefined : 0}
        aria-label={
          hero
            ? 'Globe'
            : 'Approximate alert origins. Drag or use the left and right arrow keys to rotate.'
        }
        onKeyDown={(e) => {
          if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
            e.preventDefault()
            rotate(e.key === 'ArrowLeft' ? -15 : 15)
          }
        }}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, angle: spin.current }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={move}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onPointerLeave={() => setHover(null)}
      />
      {expanded && !hero && (
        <div className="rotate">
          <button
            className="icon"
            title="Rotate west"
            onClick={() => rotate(-25)}
          >
            <ChevronLeft />
          </button>
          <button
            className="icon"
            title="Rotate east"
            onClick={() => rotate(25)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
      {locations[hover] && (
        <div className="pinTip">
          {locations[hover][0]} · {locations[hover][4]} alerts
        </div>
      )}
    </div>
  )
}
export function Origins({ locations, motion, onExpand, expanded = false }) {
  const [focus, setFocus] = useState(null),
    [reset, resetView] = useState(0)
  useEffect(() => setFocus(null), [JSON.stringify(locations.map((l) => l[1]))])
  return (
    <section className={'panel origins ' + (expanded ? 'expanded' : '')}>
      {!expanded && (
        <div className="panelTop">
          <h3>Threat origins</h3>
          <button
            className="icon"
            title="Explore threat origins"
            onClick={onExpand}
          >
            <Maximize2 />
          </button>
        </div>
      )}
      <div className="geoGrid">
        <Globe
          locations={locations}
          motion={motion}
          expanded={expanded}
          focus={focus}
          reset={reset}
        />
        {!expanded ? (
          <button className="geoFoot" onClick={onExpand}>
            <Globe2 size={15} />
            {locations.length ? (
              <>
                <b>{locations.length}</b> regions
                <span />
                <strong>{locations[0][0]}</strong>
                <b>{locations[0][4]} alerts</b>
              </>
            ) : (
              'No mapped public IPs yet'
            )}
          </button>
        ) : (
          <div className="countries">
            <div className="inline between">
              <h4>Alerts by country</h4>
              <button
                className="icon"
                title="Reset globe"
                onClick={() => {
                  setFocus(null)
                  resetView((n) => n + 1)
                }}
              >
                <RotateCcw />
              </button>
            </div>
            {!locations.length && (
              <p>Alerts with a mapped public IP will appear here.</p>
            )}
            {locations.map(([place, city, , , percent], i) => (
              <button
                key={place}
                className={focus === i ? 'chosen' : ''}
                aria-pressed={focus === i}
                onClick={() => {
                  setFocus(i)
                  resetView((n) => n + 1)
                }}
              >
                <span>{place}</span>
                <div>
                  <i
                    style={{ width: (percent * 100) / locations[0][4] + '%' }}
                  />
                </div>
                <b>{percent}</b>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
function linePath(points) {
  let s = 'M' + points[0].join(',')
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1],
      [x, y] = points[i],
      d = (x - a) * 0.33
    s += 'C' + [a + d, b, x - d, y, x, y].join(',')
  }
  return s
}
export function Spark({ series, color }) {
  const max = Math.max(1, ...series)
  const path = linePath(
    series.map((y, i) => [
      (i * 105) / (series.length - 1),
      44 - (40 * y) / max,
    ]),
  )
  return (
    <svg
      className="spark"
      viewBox="0 0 105 48"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d={path + 'L105 48H0Z'} fill={color} opacity=".09" />
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="1.7"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
export function Activity({
  data: snapshot,
  expanded = false,
  onExpand,
  liveRate = false,
  emptyAction,
}) {
  const [speed, toggle] = useState(liveRate && !snapshot.upload)
  const data = speed
    ? {
        ...snapshot,
        base: snapshot.now - 48,
        span: 48,
        series: snapshot.speed.map((x) => ({ total: x, alerts: x })),
        metrics: { total: snapshot.speed.reduce((a, b) => a + b, 0) },
      }
    : snapshot
  const [idx, setIdx] = useState(null),
    [marks, setMarks] = useState(true)
  const peak = Math.max(1, ...data.series.map((x) => x.total))
  const unit = Math.max(1, 10 ** Math.floor(Math.log10(peak / 4)))
  const max = Math.ceil(peak / (4 * unit)) * 4 * unit
  const points = data.series.map((s, i) => [
    (i * 720) / 47,
    194 - (194 * s.total) / max,
    s.total,
  ])
  const spikes = data.series.flatMap((s, i) => (s.alerts ? [i] : []))
  const imported = !speed && !!snapshot.upload
  const title = (i) => {
    const t = new Date(1000 * (data.base + (i / 48) * data.span))
    if (imported && data.span < 1)
      return '+' + Math.round((data.span * 1000 * i) / 48) + 'ms'
    if (data.span > 86400 * 2)
      return t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    if (data.span < 3600) {
      const time = t.toTimeString().slice(0, 8)
      return data.span < 60
        ? time.slice(3) + '.' + String(t.getMilliseconds()).padStart(3, '0')
        : time
    }
    return t.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  }
  const path = linePath(points.map((v) => v.slice(0, 2)))
  const id = expanded ? 'fullFill' : 'areaFill'
  return (
    <section className={'panel activity ' + (expanded ? 'expanded' : '')}>
      <div className="panelTop">
        {!expanded && <h3>{speed ? 'Alerts per second' : 'Log activity'}</h3>}
        <div className="legend">
          {liveRate ? (
            <button
              title="Switch between live rate and volume"
              onClick={() => toggle(!speed)}
            >
              {speed ? 'Show log volume' : 'Show alerts/sec'}
            </button>
          ) : (
            <span>
              <i />
              Log volume
            </span>
          )}
          <button
            onClick={() => setMarks((m) => !m)}
            aria-pressed={marks}
            title="Toggle anomaly markers"
          >
            <i />
            Anomalies
          </button>
        </div>
        {!expanded && onExpand && (
          <button
            className="icon"
            onClick={onExpand}
            title="Expand log activity"
          >
            <Maximize2 />
          </button>
        )}
      </div>
      {imported && (
        <div className="clockInfo" title={data.upload}>
          {data.clock === 'event_ts'
            ? 'Event time'
            : 'Replay time · no distinct event times'}{' '}
          · {new Date(data.base * 1000).toLocaleString()} →{' '}
          {new Date((data.base + data.span) * 1000).toLocaleString()}
          {data.missing && data.clock === 'event_ts'
            ? ' · ' + data.missing + ' undated omitted'
            : ''}
        </div>
      )}
      <div className="plot">
        <div className="yAxis">
          {[4, 3, 2, 1, 0].map((n) => (
            <span key={n}>
              {n
                ? Intl.NumberFormat('en', { notation: 'compact' }).format(
                    (max * n) / 4,
                  )
                : '0'}
            </span>
          ))}
        </div>
        <div
          className="surface"
          role={data.metrics.total ? 'img' : 'group'}
          tabIndex={data.metrics.total ? 0 : undefined}
          aria-label={
            !data.metrics.total
              ? 'No activity'
              : (speed ? 'Alerts per second' : 'Logs per interval') +
                '. Use arrow keys to explore.'
          }
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            setIdx(
              Math.min(
                47,
                Math.max(0, Math.round(((e.clientX - r.left) / r.width) * 47)),
              ),
            )
          }}
          onPointerLeave={() => setIdx(null)}
          onBlur={() => setIdx(null)}
          onKeyDown={(e) => {
            if (['ArrowLeft', 'ArrowRight'].includes(e.key))
              setIdx((x) =>
                Math.max(
                  0,
                  Math.min(47, (x ?? 24) + (e.key === 'ArrowLeft' ? -1 : 1)),
                ),
              )
          }}
        >
          <svg
            viewBox="0 0 720 194"
            preserveAspectRatio="none"
            className="area"
          >
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="var(--plot)" stopOpacity=".24" />
                <stop offset=".65" stopColor="var(--plot)" stopOpacity=".10" />
                <stop offset="1" stopColor="var(--plot)" stopOpacity=".01" />
              </linearGradient>
            </defs>
            {[0, 1, 2, 3, 4].map((n) => (
              <path
                key={n}
                d={'M0 ' + 48.5 * n + 'H720'}
                stroke="var(--grid)"
                strokeDasharray="3 4"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {!!data.metrics.total && (
              <>
                <path
                  d={path + 'L720 194H0Z'}
                  fill={'url(#' + id + ')'}
                  className="areaFill"
                />
                <path
                  d={path}
                  className="strokeIn"
                  pathLength="1"
                  fill="none"
                  stroke="var(--plot)"
                  strokeWidth="1.85"
                  vectorEffect="non-scaling-stroke"
                />
              </>
            )}
          </svg>
          {!data.metrics.total && (
            <div className="plotEmpty">
              {speed
                ? 'No alerts in the last 48 seconds'
                : emptyAction || 'Waiting for logs'}
            </div>
          )}
          {marks &&
            spikes.map((i, j) => (
              <span
                key={i}
                className="spike"
                style={{
                  left: (i / 47) * 100 + '%',
                  top: points[i][1] / 1.94 + '%',
                  animationDelay: j * 0.45 + 's',
                }}
              />
            ))}
          {!!data.metrics.total && idx !== null && (
            <>
              <div
                className="crosshair"
                style={{ left: (idx / 47) * 100 + '%' }}
              >
                <i style={{ top: points[idx][1] / 1.94 + '%' }} />
              </div>
              <div
                className="chartTip"
                style={{
                  left:
                    'clamp(0px, calc(' +
                    (idx / 47) * 100 +
                    '% - 85px), 100% - 170px)',
                }}
              >
                <small>
                  {title(idx)}
                  {title(idx) !== title(idx + 1) && ' – ' + title(idx + 1)}
                </small>
                <strong>
                  {format(points[idx][2])} {speed ? 'alerts/sec' : 'logs'}
                </strong>
                {!speed && <em>{format(data.series[idx].alerts)} flagged</em>}
              </div>
            </>
          )}
          <div className="xAxis">
            {[0, 8, 16, 24, 32, 40, 47].map((i, j) => (
              <span key={i} style={{ left: (i / 47) * 100 + '%' }}>
                {j === 6 ? (imported ? title(48) : 'Now') : title(i)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
