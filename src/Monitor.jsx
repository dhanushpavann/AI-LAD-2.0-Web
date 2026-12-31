import React, { useState, useEffect, useRef } from "react";

import {
  Radio,
  FileUp,
  FolderOpen,
  Layers,
  CheckCircle2,
  History,
  FileDown,
  MessageSquarePlus,
  CircleX,
  List,
  ArrowLeft,
  Workflow,
  ChevronRight,
  Search,
  ArrowRight,
  Download,
  Pause,
  Play,
  ScanSearch,
  BrainCircuit,
  SquareTerminal,
} from "lucide-react";

import {
  format,
  modeName,
  detectorText,
  ago,
  api,
  params,
  severity,
  statusList,
  titleOf,
  date,
  streamParser,
  download,
  reportUrl,
} from "./data";
import { ModeSelect } from "./Performance";
import { Activity as ActivityPlot } from "./Visuals";
import {
  useApp,
  Select,
  Picker,
  Field,
  Severity,
  Status,
  Card,
  Blank,
  Btn,
  Input,
  useLogs,
  Pager,
} from "./ui";

async function readUpload(input, signal, consume) {
  const url = URL.createObjectURL(
    new Blob([__IMPORT_WORKER__], { type: "text/javascript" }),
  );
  let worker;
  const abort = () => worker?.terminate();
  try {
    worker = new Worker(url);
    signal.addEventListener("abort", abort);
    while (!signal.aborted) {
      const slice = await new Promise((resolve, reject) => {
        const cancel = () => reject(signal.reason);
        signal.addEventListener("abort", cancel, { once: true });
        worker.onmessage = ({ data }) => {
          signal.removeEventListener("abort", cancel);
          if (data.error) reject(Error(data.error));
          else resolve(data);
        };
        worker.onerror = () => {
          signal.removeEventListener("abort", cancel);
          reject(Error("Could not read this file. Try a smaller upload."));
        };
        worker.postMessage(input);
      });
      await consume(slice);
      if (slice.done) break;
      input = null;
    }
  } finally {
    signal.removeEventListener("abort", abort);
    worker?.terminate();
    URL.revokeObjectURL(url);
  }
}

const demoSource = "Try demo data";
const demos = {
  Windows: ["Operating system", "Windows updates and servicing errors"],
  OpenSSH: ["Authentication", "OpenSSH sign-ins and failed attempts"],
  Apache: ["Application", "Apache web server errors and restarts"],
};
const rates = [
  "10 logs/s",
  "50 logs/s",
  "100 logs/s",
  "250 logs/s",
  "500 logs/s",
  "Instant",
];
export function useStream(refresh, notify, setRange, user) {
  const controls = useRef({ rate: rates[2], paused: false });
  const [playback, update] = useState(controls.current);
  function change(patch) {
    controls.current = { ...controls.current, ...patch };
    update(controls.current);
  }
  const task = useRef(null),
    [live, setLive] = useState(null);
  const stop = () => {
    task.current?.abort();
    task.current = null;
    setLive(null);
  };
  useEffect(() => stop, []);
  async function start(source) {
    if (task.current) return;
    const ctrl = new AbortController();
    task.current = ctrl;
    const replay = ["Upload file", "Paste logs", demoSource].includes(
      source.kind,
    );
    const batch = replay ? crypto.randomUUID() : null;
    let streamKey = "";
    let total = 0;
    change({ rate: source.rate || rates[2], paused: false });
    let n = 0,
      a = 0;
    const state = (name, scoring = false) => {
      if (!ctrl.signal.aborted) setLive({ name, n, a, total, replay, scoring });
    };
    const send = async (lines, name, stamps = [], fields = []) => {
      let prepared = null;
      if (replay && !ctrl.signal.aborted) {
        state(name, true);
        const result = await api(
          "replay/prepare",
          { workspace: user.id, epoch: user.epoch, batch, lines },
          undefined,
          ctrl.signal,
        );
        prepared = result.token;
        state(name);
      }
      for (let i = 0; i < lines.length;) {
        if (ctrl.signal.aborted) return;
        while (replay && controls.current.paused && !ctrl.signal.aborted)
          await new Promise((r) => setTimeout(r, 100));
        if (ctrl.signal.aborted) return;
        const startTime = performance.now();
        const rate = replay ? parseInt(controls.current.rate) : 0;
        const size = rate ? Math.ceil(rate / 2) : 1000;
        let len = 0,
          j = i;
        while (j < lines.length && j < i + size && len < 1500000)
          len += lines[j++].length;
        const res = await api(
          "ingest",
          {
            source: name,
            demo: source.demo,
            prepared,
            offset: prepared ? i : 0,
            epoch: user.epoch,
            workspace: user.id,
            lines: lines.slice(i, j),
            batch,
            stream_key: streamKey,
            fields: fields.length ? fields.slice(i, j) : null,
            stamps: stamps.length ? stamps.slice(i, j) : null,
          },
          undefined,
          ctrl.signal,
        );
        const delay = rate ? ((j - i) * 1000) / rate : 0;
        if (!n) setRange((old) => (replay ? 4 : old === 4 ? 1 : old));
        i = j;
        n += res.processed;
        a += res.alerts;
        state(name);
        if (!replay || n < total) refresh("stream");
        if (rate && n < total) {
          await new Promise((r) =>
            setTimeout(r, Math.max(0, delay - (performance.now() - startTime))),
          );
        }
      }
    };
    try {
      state("Connecting");
      if (source.kind === "Watch file") {
        const handle = source.watchHandle;
        let offset = 0,
          rest = "",
          lastModified = null;
        let decoder = new TextDecoder();
        while (!ctrl.signal.aborted) {
          const f = await handle.getFile();
          state(f.name);
          if (
            f.size < offset ||
            (f.size === offset && lastModified !== f.lastModified)
          ) {
            offset = 0;
            rest = "";
            decoder = new TextDecoder();
          }
          lastModified = f.lastModified;
          while (f.size > offset && !ctrl.signal.aborted) {
            const end = Math.min(offset + 1048576, f.size);
            const chunk = decoder.decode(
              await f.slice(offset, end).arrayBuffer(),
              { stream: true },
            );
            const lines = (rest + chunk).split(/\r?\n/);
            rest = lines.pop();
            if (rest.length > 65536 || chunk.includes("\0"))
              throw Error("Watch a newline-delimited text log.");
            await send(
              lines.filter((s) => s.trim()),
              f.name,
            );
            offset = end;
          }
          await new Promise((r) => setTimeout(r, 1400));
        }
      } else if (source.kind === "Network stream") {
        const url = new URL(source.url);
        if (!["http:", "https:"].includes(url.protocol))
          throw Error("Enter an HTTP or HTTPS stream URL.");
        const res = await fetch(url, {
          credentials: "omit",
          signal: ctrl.signal,
        });
        if (!res.ok) throw Error("Stream returned HTTP " + res.status);
        const reader = res.body
          .pipeThrough(new TextDecoderStream())
          .getReader();
        const key = await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(url.origin + url.pathname),
        );
        streamKey = Array.from(new Uint8Array(key)).join("-");
        state(url.host);
        const parse = streamParser(
          res.headers.get("content-type")?.includes("text/event-stream"),
        );
        while (!ctrl.signal.aborted) {
          const { value, done } = await reader.read();
          const events = parse(value || "", done);
          if (events.length) await send(events, url.host);
          if (done) break;
        }
      } else {
        if (source.file?.size > 50000000)
          throw Error(
            "For files over 50 MB use Watch file or split the upload.",
          );
        const name = source.demo
          ? "Demo · " + source.demo + ".csv"
          : source.file?.name || "Pasted logs";
        state(name, true);
        const sample = source.demo
          ? await api("demo/" + source.demo, undefined, undefined, ctrl.signal)
          : null;
        await readUpload(
          {
            file: source.file,
            text: sample ? sample.csv : source.text,
            preview: source.preview,
            name,
            limit: user.guest_limit,
          },
          ctrl.signal,
          async (part) => {
            total = part.total;
            await send(part.lines, name, part.stamps, part.fields);
          },
        );
      }
      if (!ctrl.signal.aborted)
        notify(format(n) + " logs processed · " + format(a) + " alerts");
    } catch (e) {
      if (e.name !== "AbortError")
        notify(e.message + (n ? " · " + n + " already saved" : ""));
    } finally {
      if (task.current === ctrl) {
        stop();
        refresh();
      }
    }
  }
  return { live, stop, start, playback, change };
}

export function ReplayBar() {
  const { stream: s } = useApp();
  const { live: l, playback: p, change } = s;
  if (!l?.replay || !l.total) return null;
  return (
    <div className="panel replay">
      <div className="ruleName">
        {p.paused
          ? "Paused"
          : l.scoring
            ? "Analyzing logs"
            : p.rate === "Instant"
              ? "Importing"
              : "Replaying"}{" "}
        · {l.name}
        <small>
          {l.scoring
            ? "Preparing " +
              format(l.total) +
              " logs · Large files may take several minutes"
            : format(l.n) +
              " of " +
              format(l.total) +
              " logs · " +
              format(l.a) +
              " alerts"}
        </small>
      </div>
      <progress value={l.n} max={l.total} />
      <Select
        label="Replay rate"
        value={p.rate}
        options={rates}
        change={(rate) => change({ rate })}
      />
      <Btn onClick={() => change({ paused: !p.paused })}>
        {p.paused ? <Play /> : <Pause />}
        {p.paused ? "Resume replay" : "Pause replay"}
      </Btn>
    </div>
  );
}
export function ImportLogs({ demo = false }) {
  const [rate, setRate] = useState(rates[2]);
  const { data, stream, close, changingMode } = useApp();
  const [kind, setKind] = useState(demo ? demoSource : "Upload file"),
    [sample, setSample] = useState("OpenSSH"),
    [instant, setInstant] = useState(false),
    [file, setFile] = useState(null),
    [watchHandle, setWatchHandle] = useState(null),
    [watchError, setWatchError] = useState(""),
    [text, setText] = useState(""),
    [url, setUrl] = useState("");
  const trying = kind === demoSource;
  const space = data.user.guest
    ? data.user.guest_limit - data.workspace_totals.logs
    : data.quota
      ? data.quota.max_logs - data.quota.logs
      : Infinity;
  const count = Math.max(0, Math.min(space, 2000));
  const watching = kind === "Watch file";
  const canPick = typeof window.showOpenFilePicker === "function";
  const disabled =
    !!stream.live ||
    changingMode ||
    (watching && !watchHandle) ||
    (trying && !count);

  async function chooseLog() {
    setWatchError("");
    try {
      const [handle] = await window.showOpenFilePicker();
      setWatchHandle(handle);
    } catch (error) {
      if (error.name !== "AbortError")
        setWatchError(
          "Could not open the file. Check browser permissions or choose another file.",
        );
    }
  }

  return (
    <form
      className={trying ? "modalBody form demoForm" : "modalBody form"}
      onSubmit={(e) => {
        e.preventDefault();
        if (disabled) return;
        stream.start({
          kind,
          watchHandle,
          file: kind === "Upload file" ? file : null,
          text: kind === "Paste logs" ? text : "",
          url,
          demo: trying ? sample : undefined,
          preview: trying ? count : undefined,
          rate: trying && instant ? "Instant" : rate,
        });
        close();
      }}
    >
      <div className={trying ? "demoOptions" : undefined}>
        <Picker
          label="Source"
          options={[
            "Upload file",
            demoSource,
            "Paste logs",
            "Watch file",
            "Network stream",
          ]}
          value={kind}
          change={(next) => {
            setKind(next);
            if (next === demoSource && rate === "Instant") setRate(rates[2]);
            setFile(null);
            setWatchHandle(null);
            setWatchError("");
          }}
        />
        {trying && <ModeSelect compact />}
      </div>
      {watching && (
        <>
          <div className="watchPicker">
            <button
              type="button"
              className="btn"
              disabled={!canPick}
              onClick={chooseLog}
            >
              <FolderOpen />
              {watchHandle ? "Change file" : "Choose file"}
            </button>
            <span aria-live="polite" title={watchHandle?.name}>
              {watchHandle?.name || "No file selected"}
            </span>
          </div>
          {!canPick ? (
            <p role="alert">
              Open AI LAD in Chrome or Edge over HTTPS or on localhost to watch
              a file. You can also use Upload file for a one-time import.
            </p>
          ) : (
            watchError && <p role="alert">{watchError}</p>
          )}
        </>
      )}
      {trying && (
        <div className="demoSamples" role="group" aria-label="Demo dataset">
          {Object.entries(demos).map(([key, [title, detail]]) => (
            <label key={key}>
              <input
                type="radio"
                name="sample"
                value={key}
                checked={sample === key}
                onChange={() => setSample(key)}
              />
              <span>
                {title}
                <small>{detail}</small>
              </span>
              <small>2,000</small>
            </label>
          ))}
        </div>
      )}
      {!trying && <ModeSelect compact />}
      {trying && (
        <>
          <div className="demoModes" role="group" aria-label="Analysis type">
            <Btn aria-pressed={instant} onClick={() => setInstant(true)}>
              <ScanSearch /> Instant analysis
            </Btn>
            <Btn aria-pressed={!instant} onClick={() => setInstant(false)}>
              <Play /> Live replay
            </Btn>
          </div>
          {!instant && (
            <Picker
              label="Replay speed"
              value={rate}
              options={rates.slice(0, -1)}
              change={setRate}
            />
          )}
          <p aria-live="polite">
            {!count
              ? "Workspace full. Clear logs in Settings to make space."
              : (count < 2000
                  ? "Space for a preview of the first " +
                    format(count) +
                    " events. "
                  : "2,000 events. ") +
                (instant
                  ? "Process all selected events without pauses."
                  : "About " +
                    Math.ceil(count / parseInt(rate)) +
                    " seconds of playback after scoring.")}
          </p>
        </>
      )}
      {!trying && !!data.user.guest && (
        <p>
          Guest workspace · {format(data.workspace_totals.logs)} of{" "}
          {format(data.user.guest_limit)} logs used · 8 MiB total. Sign in for
          larger imports.
        </p>
      )}
      {!trying && data.quota && (
        <p>
          {format(Math.max(0, data.quota.max_logs - data.quota.logs))} logs
          remaining ·{" "}
          {Math.max(
            0,
            (data.quota.max_bytes - data.quota.bytes) / 1048576,
          ).toFixed(1)}{" "}
          MiB available. Imported logs also use space for detection details.
        </p>
      )}
      {kind === "Upload file" && (
        <>
          <Btn
            onClick={() => {
              setFile(null);
              setKind(demoSource);
              if (rate === "Instant") setRate(rates[2]);
            }}
          >
            <Play /> Try demo data
          </Btn>
          <label className="fileDrop">
            <FileUp aria-hidden="true" />
            <span>{file?.name || "Choose a file or drop it here"}</span>
            <small>
              {file ? format(file.size) + " bytes" : "Log, text, JSONL or CSV"}
            </small>
            <input
              type="file"
              aria-label="Log, text, JSONL or CSV file"
              required
              onChange={(e) => setFile(e.target.files[0] || null)}
            />
          </label>
          <p>
            {!data.user.guest && "Up to 50 MB. "}For CSV, the detector reads the
            Content, Message or equivalent log column.
          </p>
        </>
      )}
      {kind === "Paste logs" && (
        <label>
          Log lines
          <textarea
            autoFocus
            required
            value={text}
            placeholder="Paste your logs, one per line"
            onChange={(e) => setText(e.target.value)}
          />
        </label>
      )}
      {["Upload file", "Paste logs"].includes(kind) && (
        <>
          <Picker
            label="Replay speed"
            value={rate}
            options={rates}
            change={setRate}
          />
          <p>
            2,000 logs take{" "}
            {rate === "Instant"
              ? "one bulk import"
              : "about " + Math.ceil(2000 / parseInt(rate)) + " seconds"}
            . The chart uses event timestamps when available. Replay follows
            file order.
          </p>
        </>
      )}
      {watching && canPick && (
        <p>
          Keep this tab open to read existing and new lines as they end with a
          newline. Restarting reads the file from the beginning.
        </p>
      )}
      {kind === "Network stream" && (
        <>
          <Input
            type="url"
            value={url}
            label="HTTP text stream URL"
            required
            onChange={(e) => setUrl(e.target.value)}
          />
          <p>
            One log per line or one event per SSE message. The source must allow
            browser access from this address. Credentials are omitted.
          </p>
        </>
      )}
      <div className="note">
        {trying ? (
          <>
            Masked historical logs from{" "}
            <a
              href="https://github.com/logpai/loghub"
              target="_blank"
              rel="noreferrer"
            >
              Loghub
            </a>{" "}
            for research. Results stay in this workspace. Demo imports skip
            response rules and email.
          </>
        ) : data.storage === "postgresql" ? (
          "Raw logs are saved in the server’s PostgreSQL database. Only import logs you may share with this service."
        ) : (
          "Raw logs are saved in your local workspace. Each import adds new records."
        )}
      </div>
      <div className="importActions">
        <button type="submit" disabled={disabled} className="btn primary">
          {trying
            ? instant
              ? "Analyze now"
              : "Start replay"
            : watching
              ? "Start watching"
              : kind === "Network stream"
                ? "Connect"
                : "Analyze logs"}
          <ArrowRight />
        </button>
      </div>
    </form>
  );
}

function ListNotice({ result, alerts = false, filtered, reset }) {
  const { data, showAllTime, period } = useApp();
  const item = alerts ? "alerts" : "logs";
  if (result?.loading)
    return (
      <div className="empty listNotice" role="status">
        Loading {item}…
      </div>
    );
  if (result?.error)
    return (
      <div className="empty listNotice" role="alert">
        Could not load {item}. {result.error}
        <Btn onClick={result.retry}>Retry</Btn>
      </div>
    );
  if (filtered)
    return (
      <div className="empty listNotice">
        No {item} match these filters.<Btn onClick={reset}>Reset filters</Btn>
      </div>
    );
  if (period !== 0 && data.workspace_totals?.[item])
    return (
      <div className="empty listNotice">
        No {item} in this period.<Btn onClick={showAllTime}>Show all time</Btn>
      </div>
    );
  return (
    <Blank>
      {alerts
        ? data.metrics.total
          ? "No alerts were raised for these logs."
          : "Alerts will appear here as logs are processed."
        : "Add a log file or connect a stream to begin."}
    </Blank>
  );
}

function BehaviorFilter({ active, change }) {
  const { data } = useApp();
  const count = data.performance.reduce(
    (sum, row) => sum + (row.behavioral || 0),
    0,
  );
  return count || active ? (
    <button
      type="button"
      className="btn behaviorFilter"
      title="Show only alerts with behavioral or timing evidence in this period"
      aria-pressed={active}
      onClick={() => change(!active)}
    >
      Behavior · {format(count)}
    </button>
  ) : null;
}

// Keep long payloads intact in event details. Highlight only the visible preview.
const LogMessage = React.memo(function LogMessage({ text, query }) {
  const preview = text.length > 1400 ? text.slice(0, 1400) + "…" : text;
  const term = query
    .trim()
    .slice(0, 128)
    .replace(/[.*+?^$()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(
    "(" +
      (term ? term + "|" : "") +
      "\\b(?:\\d{1,3}(?:\\.\\d{1,3}){3}|GET|POST|PUT|PATCH|DELETE|HEAD|ERROR|WARN(?:ING)?|CRITICAL|FAILED|FAILURE|DENIED|FATAL|EXCEPTION)\\b)",
    "gi",
  );
  return preview.split(pattern).map((value, i) => {
    if (!(i % 2)) return value;
    if (term && value.toLowerCase() === query.trim().toLowerCase())
      return <mark key={i}>{value}</mark>;
    return (
      <span
        key={i}
        className={
          /^\d/.test(value)
            ? "tokenAddress"
            : /^(GET|POST|PUT|PATCH|DELETE|HEAD)$/i.test(value)
              ? "tokenMethod"
              : "tokenRisk"
        }
      >
        {value}
      </span>
    );
  });
});

export function Monitor({ initialQuery }) {
  const { data, stream, open, pick, period } = useApp();
  const [paused, pause] = useState(false),
    [q, Q] = useState(initialQuery || ""),
    [level, L] = useState(""),
    [behavioral, filterBehavior] = useState(false),
    [offset, O] = useState(0),
    [after, A] = useState(0);
  const result = useLogs(
    {
      q,
      severity: level,
      behavioral,
      offset,
      after,
      period,
    },
    paused,
  );
  const { rows, count } = result;
  useEffect(() => O(0), [q, level, after, period, behavioral]);
  useEffect(() => {
    if (!result.loading && !result.error && offset && offset >= count) O(0);
  }, [result.loading, result.error, count, offset]);
  const [frozen, freeze] = useState(null);
  const d = frozen || data;
  return (
    <div className="stack">
      <section className="panel stream">
        <div className="filterRow">
          <Field
            value={q}
            change={Q}
            placeholder="Search logs, services or IPs"
          />
          <Select
            label="Level"
            options={["All levels", ...severity]}
            value={level || "All levels"}
            change={(v) => L(v === "All levels" ? "" : v)}
          />
          <BehaviorFilter active={behavioral} change={filterBehavior} />
          <Btn onClick={() => pause(!paused)}>
            {paused ? <Play /> : <Pause />}
            {paused ? "Resume view" : "Pause view"}
          </Btn>
          <Btn
            disabled={!rows.length && !after}
            onClick={async () => {
              A(after ? 0 : (await api("logs")).rows[0]?.id || 0);
            }}
          >
            {after ? "Show history" : "Clear view"}
          </Btn>
          <Btn
            disabled={!rows.length}
            onClick={() =>
              download(
                "ai-lad-snapshot.txt",
                rows
                  .map((r) => r.raw)
                  .reverse()
                  .join("\n"),
              )
            }
          >
            <Download />
            Snapshot
          </Btn>
        </div>
        <div className="streamInfo inline">
          <Radio />
          <span className="streamLabel">
            {paused
              ? "View paused"
              : stream.live
                ? stream.live.name +
                  " · " +
                  format(stream.live.n ?? 0) +
                  " processed"
                : "Stored logs · newest first"}
          </span>
          <span className="push">
            {result.loading
              ? "Loading…"
              : result.error
                ? "Unavailable"
                : format(count) + " matching"}
          </span>
          <button
            className="textBtn danger"
            title={
              data.workspace_totals
                ? undefined
                : "Restart AI LAD to enable clearing."
            }
            disabled={
              !data.workspace_totals ||
              (!data.workspace_totals.logs && !stream.live)
            }
            onClick={() => open("clear")}
          >
            Clear all logs and alerts
          </button>
        </div>
        <div className="logLines">
          {!!rows.length && (
            <div className="logHeader" aria-hidden="true">
              <span>Time</span>
              <span>Level</span>
              <span>Source</span>
              <span>Source IP</span>
              <span>Message</span>
            </div>
          )}
          {rows.map((r) => (
            <button
              className="logline"
              data-severity={r.severity}
              key={r.id}
              onClick={() => pick(r)}
            >
              <time title={date(r.ts)}>
                {new Date(r.ts * 1000).toLocaleTimeString("en-GB")}
              </time>
              <b className={r.severity}>
                {r.blocked ? "Filtered" : r.severity}
              </b>
              <span title={r.source}>{r.source}</span>
              <span title={r.ip || undefined}>{r.ip || "—"}</span>
              <span className="logMessage">
                {r.behavior_kind && (
                  <b className="behaviorLabel">{r.behavior_kind} · </b>
                )}
                <LogMessage text={r.raw} query={q} />
              </span>
            </button>
          ))}
          {!rows.length && (
            <ListNotice
              result={result}
              filtered={q || level || after || behavioral}
              reset={() => {
                Q("");
                L("");
                filterBehavior(false);
                A(0);
                O(0);
              }}
            />
          )}
        </div>
        {!!rows.length && <Pager {...{ offset, setOffset: O, count }} />}
      </section>
      <div className="plots">
        <ActivityPlot key={period} data={d} liveRate />
        <Card
          title="Detector activity"
          tools={
            <Btn onClick={() => freeze(frozen ? null : data)}>
              {frozen ? "Resume graph" : "Freeze graph"}
            </Btn>
          }
        >
          <Breakdown rows={d.groups.engine} label={detectorText} />
          <div className="panelFoot">
            {d.metrics.alerts} anomalies · {d.metrics.total} processed in this
            period
          </div>
        </Card>
      </div>
    </div>
  );
}
export function Breakdown({ rows, label = (value) => value }) {
  return rows.length ? (
    <div className="bars">
      {rows.map((r) => (
        <div key={r.label}>
          <span>{label(r.label)}</span>
          <div>
            <i
              style={{
                width: (r.n / Math.max(...rows.map((r) => r.n))) * 100 + "%",
              }}
            />
          </div>
          <b>{format(r.n)}</b>
        </div>
      ))}
    </div>
  ) : (
    <Blank>No matching events</Blank>
  );
}

const reviews = ["Unreviewed", "True positive", "False positive"];

function AlertReview({ row }) {
  const { run } = useApp();
  const [value, setValue] = useState(row.feedback || reviews[0]);
  const [busy, setBusy] = useState(false);
  const mark = async (next) => {
    if (busy || next === value) return;
    setBusy(true);
    await run(async () => {
      await api("alerts/" + row.id + "?" + params({ feedback: next }), {});
      setValue(next);
    }, "Feedback saved");
    setBusy(false);
  };
  return (
    <div className="reviewBox">
      <div className="inline between">
        <h4>Analyst feedback</h4>
        {value === reviews[0] ? (
          <span>Unreviewed</span>
        ) : (
          <button
            disabled={busy}
            className="textBtn"
            onClick={() => mark(reviews[0])}
          >
            Clear feedback
          </button>
        )}
      </div>
      <div className="inline">
        {reviews.slice(1).map((choice, i) => (
          <Btn
            key={choice}
            aria-pressed={value === choice}
            disabled={busy}
            onClick={() => mark(choice)}
          >
            {i ? <CircleX /> : <CheckCircle2 />}
            {choice}
          </Btn>
        ))}
      </div>
      <p>Feedback is saved separately from alert status and model scores.</p>
    </div>
  );
}

function Investigation({ id, paused }) {
  const { run, version } = useApp();
  const [info, setInfo] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [limit, show] = useState(20);
  const [tick, reload] = useState(0);
  const [fmt, setFmt] = useState("PDF");
  const url = "incidents/" + id;
  const refresh = paused ? 0 : version;
  useEffect(() => {
    const controller = new AbortController();
    api(url + "?limit=" + limit, undefined, undefined, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setInfo(data);
          setError("");
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [url, limit, refresh, tick]);
  const change = async (body) => {
    if (busy) return;
    setBusy(true);
    await run(
      async () => {
        await api(url, body);
        if (body.action === "note") setNote("");
      },
      body.action === "note"
        ? "Note added"
        : body.action === "priority"
          ? "Priority updated"
          : "Incident resolved",
    );
    reload((t) => t + 1);
    setBusy(false);
  };
  const downloadReport = async () => {
    setBusy(true);
    await run(async () => {
      const report = await api(url + "/report?fmt=" + fmt, {});
      window.location.href = reportUrl(report.id);
    }, "Investigation saved to Reports");
    setBusy(false);
  };
  if (error)
    return (
      <div className="inline caseError" role="alert">
        {error}
        <Btn onClick={() => reload((t) => t + 1)}>Retry</Btn>
      </div>
    );
  if (!info) return <div className="caseError">Loading investigation…</div>;
  const resolve = () => {
    if (
      confirm(
        "Resolve all " +
          format(info.open_count) +
          " open alerts in incident #" +
          id +
          "? This includes alerts hidden by filters. Their evidence and feedback will be kept.",
      )
    ) {
      change({
        action: "resolve",
        latest: info.latest,
        revision: info.revision,
      });
    }
  };
  return (
    <div className="investigation">
      <div className="caseHeading inline">
        <div className="caseIdentity">
          <h3>
            Incident #{id} · {info.incident_kind}
          </h3>
          <span>
            {info.incident_actor} · {format(info.events)} total ·{" "}
            {format(info.open_count)} open
          </span>
        </div>
        <div className="inline caseActions">
          <span>Priority</span>
          <Select
            label="Incident priority"
            disabled={busy}
            value={info.priority}
            options={["Unassigned", "Low", "Medium", "High", "Urgent"]}
            change={(priority) => change({ action: "priority", priority })}
          />
          <Btn primary onClick={resolve} disabled={busy || !info.open_count}>
            <CheckCircle2 />
            {info.open_count ? "Resolve incident" : "Resolved"}
          </Btn>
        </div>
      </div>
      <div className="caseWork">
        <div className="caseEntry">
          <div className="inline">
            <MessageSquarePlus />
            <h4>Investigation notes</h4>
          </div>
          <textarea
            aria-label="Investigation note"
            placeholder="Record evidence, reasoning or next steps…"
            value={note}
            disabled={busy}
            onChange={(e) => setNote(e.target.value)}
            maxLength={2000}
          />
          <div className="inline between">
            <span>
              {format(info.confirmed)} true · {format(info.dismissed)} false ·{" "}
              {format(info.events - info.confirmed - info.dismissed)} unreviewed
            </span>
            <Btn
              disabled={busy || !note.trim()}
              onClick={() => change({ action: "note", note })}
            >
              Add note
            </Btn>
          </div>
        </div>
        <div className="caseHistory">
          <div className="inline">
            <History />
            <h4>Investigation timeline</h4>
          </div>
          <div className="caseScroll" tabIndex={0}>
            {info.history.map((item) => (
              <div key={item.id} className="caseAction">
                <strong>
                  {item.kind}
                  {item.alert_id ? " · #" + item.alert_id : ""}
                </strong>
                <small>
                  {item.author} · {date(item.ts)}
                </small>
                <p>{item.detail}</p>
              </div>
            ))}
            {info.more ? (
              limit < 500 ? (
                <button
                  className="textBtn"
                  onClick={() => show((n) => Math.min(500, n + 30))}
                >
                  Show earlier activity
                </button>
              ) : (
                <small>Download the report for the full timeline.</small>
              )
            ) : (
              <div className="caseAction">
                <strong>First alert · #{info.first_id}</strong>
                <small>{date(info.first_seen)}</small>
                <p>{info.source}</p>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="caseFooter inline">
        <span>
          Actions and reports cover the full incident. Filters apply to the
          alerts below.
        </span>
        <div className="inline">
          <Select
            label="Investigation report format"
            options={["PDF", "JSON"]}
            value={fmt}
            change={setFmt}
          />
          <Btn disabled={busy} onClick={downloadReport}>
            <FileDown />
            Investigation report
          </Btn>
        </div>
      </div>
    </div>
  );
}

function Incidents({ rows, select }) {
  return (
    <>
      <div className="incidentGrid labels">
        <span>Peak</span>
        <span>Incident / source</span>
        <span>Related activity</span>
        <span>Priority</span>
        <span>Alerts</span>
        <span>Open</span>
        <span>Latest</span>
      </div>
      {rows.map((r) => (
        <button
          className="incidentGrid incidentRow"
          key={r.incident_id}
          onClick={() => select(r.incident_id)}
        >
          <Severity value={r.severity} />
          <span>
            <strong>
              #{r.incident_id} · {r.incident_kind}
            </strong>
            <small title={r.source}>{r.source}</small>
          </span>
          <span>
            <strong title={r.incident_actor}>
              {r.incident_actor.startsWith("Source · ")
                ? r.events > 1
                  ? "Repeated event pattern"
                  : "Single event"
                : r.incident_actor}
              {r.ip_count > 1 ? " · " + format(r.ip_count) + " IPs" : ""}
            </strong>
            <small title={r.sample}>{r.sample}</small>
          </span>
          <span className={"casePriority " + r.priority}>
            {r.priority === "Unassigned" ? "—" : r.priority}
          </span>
          <span className="incidentTotal">{format(r.events)}</span>
          <span className={r.open_count ? "" : "incidentClosed"}>
            {r.open_count ? format(r.open_count) : "Resolved"}
          </span>
          <span
            title={
              r.clock === "File order"
                ? "Ingested " + date(r.last_at)
                : date(r.first_at) + " – " + date(r.last_at)
            }
          >
            {r.clock === "File order"
              ? "#" + r.latest
              : new Date(r.last_at * 1000).toLocaleTimeString([], {
                  hour12: false,
                })}
            <small>
              {r.clock === "File order"
                ? "File order"
                : new Date(r.last_at * 1000).toLocaleDateString()}
            </small>
          </span>
          <ChevronRight size={16} />
        </button>
      ))}
    </>
  );
}

export function Alerts({ overview = false, only = false }) {
  const { data, go, pick, run, period } = useApp();
  const [q, Q] = useState(""),
    [feedback, setFeedback] = useState(""),
    [sev, S] = useState(""),
    [behavioral, filterBehavior] = useState(false),
    [status, T] = useState(only ? "Open" : ""),
    [view, setView] = useState("alerts"),
    [incident, setIncident] = useState(0),
    [groupOffset, saveOffset] = useState(0),
    [offset, O] = useState(0),
    [paused, P] = useState(false);
  const grouped = view === "incidents" && !incident;
  const switchView = (next, id = 0) => {
    if (id) saveOffset(offset);
    O(incident && next === "incidents" && !id ? groupOffset : 0);
    setIncident(id);
    setView(next);
  };
  const filters = {
    grouped,
    ...(feedback ? { feedback } : {}),
    incident,
    q,
    severity: sev,
    status,
    alerts: true,
    offset,
    behavioral,
  };
  const res = useLogs(
    {
      ...filters,
      period,
    },
    paused,
    !overview,
  );
  const rows = overview ? data.recent : res.rows;
  useEffect(() => {
    O(0);
    saveOffset(0);
  }, [period, q, sev, status, behavioral, feedback]);
  useEffect(() => setIncident(0), [period]);
  useEffect(() => {
    if (
      !overview &&
      !res.loading &&
      !res.error &&
      offset &&
      offset >= res.count
    )
      O(0);
  }, [overview, res.loading, res.error, res.count, offset]);
  return (
    <section className="panel listPanel">
      {overview ? (
        <div className="panelTop">
          <h3>Recent alerts</h3>
          <button className="textBtn push" onClick={() => go(2)}>
            View all alerts <ArrowRight />
          </button>
        </div>
      ) : (
        <>
          <div className="incidentNav inline">
            <div className="incidentTabs" role="group" aria-label="Alert view">
              <button
                aria-pressed={view === "alerts"}
                onClick={() => switchView("alerts")}
              >
                <List />
                Individual alerts
              </button>
              <button
                aria-pressed={view === "incidents"}
                onClick={() => switchView("incidents")}
              >
                <Layers />
                Incidents
              </button>
            </div>
            {incident ? (
              <button
                className="textBtn"
                onClick={() => switchView("incidents")}
              >
                <ArrowLeft />
                Back to incidents
              </button>
            ) : (
              grouped && (
                <span>
                  Related alerts from one source · Up to 5 min apart, or 64 rows
                  for undated files
                </span>
              )
            )}
          </div>
          {!!incident && (
            <Investigation id={incident} key={incident} paused={paused} />
          )}
          <div className="filterRow">
            <Field
              value={q}
              change={Q}
              placeholder="Search alerts, accounts, IPs or #incident"
            />
            <Select
              label="Severity"
              options={["All severities", ...severity]}
              value={sev || "All severities"}
              change={(v) => S(v === "All severities" ? "" : v)}
            />
            <Select
              label="Status"
              options={["All statuses", "Open", ...statusList]}
              value={status || "All statuses"}
              change={(v) => T(v === "All statuses" ? "" : v)}
            />
            <Select
              label="Review filter"
              value={feedback || "All reviews"}
              options={["All reviews", ...reviews]}
              change={(v) => setFeedback(v === "All reviews" ? "" : v)}
            />
            <BehaviorFilter active={behavioral} change={filterBehavior} />
            <Btn onClick={() => P(!paused)}>{paused ? "Resume" : "Pause"}</Btn>
            <Btn
              title="Export matching individual alerts with incident IDs"
              disabled={!rows.length}
              onClick={() =>
                run(async () => {
                  const r = await api("reports", {
                    kind: "Anomaly details",
                    fmt: "CSV",
                    search: q,
                    feedback: feedback || null,
                    incident,
                    behavioral,
                    status,
                    severity: sev,
                    start: period > 0 ? data.now - period : 0,
                    latest: period === -1,
                  });
                  window.location.href = reportUrl(r.id);
                })
              }
            >
              <Download />
              CSV
            </Btn>
          </div>
          {view === "incidents" && !res.error && (
            <div className="incidentInfo inline">
              <strong>
                {incident
                  ? "Linked alerts"
                  : res.loading
                    ? "Incidents"
                    : format(res.count) +
                      (res.count === 1 ? " incident" : " incidents")}
              </strong>
              {!res.loading && (
                <span>
                  {format(grouped ? res.total : res.count)} matching{" "}
                  {(grouped ? res.total : res.count) === 1 ? "alert" : "alerts"}
                </span>
              )}
            </div>
          )}
        </>
      )}
      {grouped ? (
        <Incidents rows={rows} select={(id) => switchView("incidents", id)} />
      ) : (
        <>
          <div className="alertGrid labels">
            <span>Severity</span>
            <span>Alert</span>
            <span>Source IP</span>
            <span>Detected by</span>
            <span>Status</span>
            <span>Time</span>
          </div>
          {rows.map((r) => (
            <button
              key={r.id}
              className="alertGrid alertRow"
              onClick={() => pick(r)}
            >
              <Severity value={r.severity} />
              <span title={r.raw} className="alertName">
                {titleOf(r)}
                {r.feedback && r.feedback !== "Unreviewed" && (
                  <small className="reviewLabel">{r.feedback}</small>
                )}
              </span>
              <span className="mono address" title={r.ip || undefined}>
                {r.ip || "—"}
              </span>
              <span className="engine">
                {r.ml ? <BrainCircuit /> : <Workflow />}
                {detectorText(r.engine)}
              </span>
              <Status value={r.status} />
              <span
                title={date(incident && r.event_ts != null ? r.event_ts : r.ts)}
                className="time"
              >
                {incident && r.event_ts != null
                  ? new Date(r.event_ts * 1000).toLocaleTimeString([], {
                      hour12: false,
                    })
                  : ago(r.ts)}
              </span>
              <ChevronRight size={16} className="arrow" />
            </button>
          ))}
        </>
      )}
      {!rows.length && (
        <ListNotice
          alerts
          result={overview ? null : res}
          filtered={q || sev || status || behavioral || feedback}
          reset={() => {
            Q("");
            S("");
            setFeedback("");
            filterBehavior(false);
            T("");
            O(0);
          }}
        />
      )}
      {!overview && !!rows.length && (
        <Pager offset={offset} setOffset={O} count={res.count} />
      )}
    </section>
  );
}
export function Details({ row: r }) {
  const { data, open, run, close, go, investigate } = useApp();
  const [status, S] = useState(r.status),
    [timeline, setTimeline] = useState([]);
  useEffect(() => {
    if (r.alert)
      api("timeline/" + r.id)
        .then(setTimeline)
        .catch(() => setTimeline([]));
  }, [r.id]);
  const fields = r.fields ? JSON.parse(r.fields) : {};
  const blocked = data.blocks.some((b) => b.ip === r.ip);
  return (
    <div className="modalBody details">
      <div className="inline">
        <Severity value={r.severity} />
        <span className="mono">#{r.id}</span>
        <Status value={r.status} />
      </div>
      <h2>{r.source}</h2>
      {r.alert === 1 && <AlertReview key={r.id} row={r} />}
      {r.behavior && (
        <div className="evidence behaviorEvidence">
          <strong>{r.behavior_kind}</strong>
          <p>{r.behavior}</p>
        </div>
      )}
      <div className="evidence">
        <div className="inline">
          <SquareTerminal />
          Raw event
        </div>
        <code>{r.raw}</code>
      </div>
      <dl>
        {[
          [
            "Incident",
            r.incident_id
              ? "#" + r.incident_id + " · " + r.incident_kind
              : null,
          ],
          ["Ingested", date(r.ts)],
          [
            "Event time",
            r.event_ts != null ? date(r.event_ts) : r.original || "Unavailable",
          ],
          ["Account", fields.user],
          ["Host", fields.host],
          ["Action", fields.action],
          ["Outcome", fields.outcome],
          ["Reported country", fields.country],
          ["Transfer bytes", fields.size],
          ["Path", fields.path],
          ["Source IP", r.ip],
          ["Country", r.country],
          ["Network", r.org],
          ["Detector", detectorText(r.engine)],
          [
            "Mode",
            r.mode === "hybrid" && r.advanced_flag == null
              ? "Legacy hybrid"
              : modeName(r.mode),
          ],
          ["Forest", r.margin == null ? null : r.model],
          [
            "ML decision",
            r.advanced_flag == null
              ? null
              : r.rare
                ? "Rare outcome"
                : r.advanced_flag
                  ? "Anomaly"
                  : "Normal",
          ],
          ["ML score", r.advanced_score?.toFixed(5)],
          [
            "Scoring time",
            r.inference_ms == null
              ? null
              : r.inference_ms.toFixed(3) + " ms / log",
          ],
          [r.rule_reason ? "Context rule" : "Keyword", r.keyword],
          ["Rule evidence", detectorText(r.rule_reason)],
          ["Forest margin", r.margin?.toFixed(6)],
          ["Combined score", r.score],
        ].map(
          ([k, v]) =>
            v !== "" &&
            v != null && (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ),
        )}
      </dl>
      <p className="note">
        {r.advanced_flag != null
          ? r.mode === "advanced"
            ? "ML scores use learned cutoffs and context. Scores are not probabilities."
            : r.margin == null
              ? "Hybrid combines ML and context rules. Behavior can raise the severity."
              : "Hybrid combines ML, rules and the recorded forest."
          : r.mode === "heuristic_only" && r.rule_reason != null
            ? "Context rules distinguish failures from status updates, configuration and recovery messages."
            : "Threshold > 0.4. Forest hits contribute 1.5 points. Keywords add 0, 0.5, 1.2 or 2 points."}
      </p>
      <Btn primary onClick={() => investigate(r)}>
        <ScanSearch />
        Analyze with AI Forensics
      </Btn>
      {r.alert === 1 && (
        <>
          <div className="line" />
          <h4>Alert status</h4>
          <div className="inline">
            <Select
              label="Update status"
              value={status}
              options={statusList}
              change={S}
            />
            <Btn
              disabled={status === r.status}
              onClick={() =>
                run(async () => {
                  await api("alerts/" + r.id + "?" + params({ status }), {});
                  close();
                }, "Alert updated")
              }
            >
              Save status
            </Btn>
          </div>
        </>
      )}
      {r.ip && (
        <>
          <div className="line" />
          <div className="inline">
            <Btn onClick={() => go(7, r.ip)}>Inspect IP</Btn>
            <Btn
              onClick={() =>
                run(async () => {
                  await api(
                    "block?" + params({ ip: r.ip, remove: blocked }),
                    {},
                  );
                  close();
                }, "Blocklist updated")
              }
            >
              {blocked ? "Unblock" : "Block in app"}
            </Btn>
          </div>
        </>
      )}
      {timeline.length > 1 && (
        <>
          <div className="line" />
          <h4>Earlier alerts from this {r.ip ? "IP" : "source"}</h4>
          {timeline.slice(1).map((x) => (
            <div className="timeline" key={x.id}>
              <small>
                #{x.id} · {date(x.ts)}
              </small>
              <p>{x.raw.slice(0, 110)}</p>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
