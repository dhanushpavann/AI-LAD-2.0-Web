import React, { useState } from "react";

import {
  Settings,
  ChevronRight,
  Search,
  Download,
  Database,
} from "lucide-react";

import { ModeSelect } from "./Performance";
import { format, api, severity, date, download, providerLabel } from "./data";

import {
  useApp,
  Workspace,
  Select,
  Picker,
  Field,
  Toggle,
  Severity,
  Card,
  Blank,
  Btn,
  Input,
} from "./ui";

const empty = {
  name: "",
  priority: 5,
  enabled: true,
  condition: "Severity",
  value: "Critical",
  attempts: 5,
  window: 60,
  action: "Log event",
  duration: 60,
  hook: "",
};
export function Rules({ edit }) {
  const { data, run } = useApp();
  const [q, Q] = useState(""),
    [filter, F] = useState("All rules");
  const list = data.rules.filter(
    (r) =>
      (r.name + " " + r.action + " " + r.condition)
        .toLowerCase()
        .includes(q.toLowerCase()) &&
      (filter === "All rules" || r.enabled === (filter === "Enabled")),
  );
  return (
    <div className="stack">
      <Card
        title="Automation rules"
        tools={
          <span className="chip">
            {data.rules.filter((r) => r.enabled).length} enabled
          </span>
        }
      >
        <div className="filterRow">
          <Field placeholder="Search rules" value={q} change={Q} />
          <Select
            label="Filter"
            options={["All rules", "Enabled", "Disabled"]}
            value={filter}
            change={F}
          />
          <label className="btn">
            Import JSON
            <input
              hidden
              type="file"
              accept=".json"
              onChange={(e) => {
                const f = e.target.files[0];
                e.target.value = "";
                if (f)
                  run(async () => {
                    const rules = JSON.parse(await f.text());
                    if (!Array.isArray(rules))
                      throw Error("Select a rules JSON array.");
                    await api(
                      "rules",
                      rules.map((r) => ({ ...r, enabled: false })),
                    );
                  }, "Rules imported disabled for review");
              }}
            />
          </label>
          <Btn
            disabled={!data.rules.length}
            onClick={() =>
              download(
                "ai-lad-rules.json",
                JSON.stringify(data.rules, null, 2),
                "application/json",
              )
            }
          >
            <Download />
            Export
          </Btn>
        </div>
        {list.map((r) => (
          <div key={r.id} className="rule">
            <span className="colorBox">{r.priority}</span>
            <button className="ruleName" onClick={() => edit(r)}>
              {r.name}
              <small>
                {r.condition} ·{" "}
                {r.condition === "Repeated event"
                  ? r.attempts + " in " + r.window + "s"
                  : r.value}{" "}
                → {r.action}{" "}
                {r.action === "Block IP" ? r.duration + " min" : ""}
              </small>
            </button>
            <Toggle
              label={r.name}
              checked={r.enabled}
              onChange={() =>
                run(
                  () =>
                    api("rules?id=" + r.id, [{ ...r, enabled: !r.enabled }]),
                  "Rule updated",
                )
              }
            />
            <button className="icon" title="Edit" onClick={() => edit(r)}>
              <ChevronRight />
            </button>
          </div>
        ))}
        {!list.length && (
          <Blank>
            {data.rules.length
              ? "No matching rules"
              : "Create a response rule to act on incoming anomalies."}
          </Blank>
        )}
        <div className="panelFoot">
          Lower priority numbers run first. App blocks and hooks end processing
          for that alert.
        </div>
      </Card>
      <Card title="Recent activity">
        {data.audit.slice(0, 15).map((r) => (
          <div key={r.id} className="rule">
            <div className="ruleName">
              {r.action}
              <small>{r.detail}</small>
            </div>
            <small>{date(r.ts)}</small>
          </div>
        ))}
      </Card>
    </div>
  );
}
export function RuleEditor({ rule }) {
  const { data, run, close, notify } = useApp();
  const [r, set] = useState(rule || empty),
    [result, R] = useState(null);
  const update = (k, v) => {
    R(null);
    set({ ...r, [k]: v });
  };
  const field = (key, label, props = {}) => (
    <Input
      required
      label={label}
      value={r[key]}
      onChange={(e) => update(key, e.target.value)}
      {...props}
    />
  );
  const picker = (key, label, options) => (
    <Picker
      label={label}
      options={options}
      value={r[key]}
      change={(v) => update(key, v)}
    />
  );
  const save = (e) => {
    e.preventDefault();
    run(async () => {
      await api("rules?id=" + (r.id || 0), [r]);
      close();
    }, "Rule saved");
  };
  return (
    <form className="modalBody form" onSubmit={save}>
      {field("name", "Rule name", { maxLength: 80 })}
      {field("priority", "Priority (1 runs first)", {
        type: "number",
        min: 1,
        max: 100,
      })}
      <Picker
        label="Trigger"
        value={r.condition}
        options={["Severity", "Content", "IP / CIDR", "Repeated event"]}
        change={(v) => {
          set({
            ...r,
            condition: v,
            value: v === "Severity" ? "Critical" : "",
          });
          R(null);
        }}
      />
      {r.condition === "Severity" ? (
        picker("value", "At least", severity)
      ) : r.condition === "Repeated event" ? (
        <div className="inline">
          {field("attempts", "Events per IP", { type: "number", min: 1 })}
          {field("window", "Window (seconds)", { type: "number", min: 1 })}
        </div>
      ) : (
        field("value", r.condition === "Content" ? "Contains" : "IP or subnet")
      )}
      {picker("action", "Action", [
        "Log event",
        "Block IP",
        ...(data.user.guest ? [] : ["Send email", "Run hook"]),
      ])}
      {r.action === "Block IP" && (
        <>
          {field("duration", "Duration in minutes", { type: "number", min: 1 })}
          <p>Filter future entries in this app. No firewall changes.</p>
        </>
      )}
      {r.action === "Run hook" && (
        <>
          {picker("hook", "Installed executable", ["", ...data.hooks])}
          <p>
            Only local executables installed in hooks/ are available. Event
            details pass via standard input.
          </p>
        </>
      )}
      {r.action === "Send email" && (
        <p>
          {data.smtp
            ? "Sends to your account address."
            : "Set SMTP credentials in the backend environment before enabling delivery."}
        </p>
      )}
      <div className="inline between">
        Enabled
        <Toggle
          label="Enabled"
          checked={r.enabled}
          onChange={() => update("enabled", !r.enabled)}
        />
      </div>
      {result && (
        <p className="note">
          {result.count} matches across {result.total} recent alerts. No actions
          performed.
        </p>
      )}
      <div className="inline wrapButtons">
        <button className="btn primary">Save rule</button>
        <Btn onClick={() => run(async () => R(await api("rules/test", r)))}>
          Test on history
        </Btn>
        {rule && (
          <Btn
            onClick={() =>
              confirm("Delete this rule?") &&
              run(async () => {
                await api("rules/" + r.id, undefined, "DELETE");
                close();
              }, "Rule deleted")
            }
          >
            Delete
          </Btn>
        )}
      </div>
    </form>
  );
}
export function SettingsPanel() {
  const { data, run, setPrefs, logout, notify, open, stream, go } = useApp();
  const u = data.user,
    p = u.prefs;
  const change = (k) => (v) =>
    setPrefs({ ...p, [k]: k === "scale" ? Number(v) : v });
  const picker = (k, label, options) => (
    <Picker label={label} options={options} change={change(k)} value={p[k]} />
  );
  const toggle = async (k) => {
    if (
      k === "desktop" &&
      !p[k] &&
      (!window.Notification ||
        (await Notification.requestPermission()) !== "granted")
    )
      return notify("Enable notifications in your browser.");
    if (k === "sound" && !p[k]) beep();
    change(k)(!p[k]);
  };
  return (
    <div className="settingsGrid">
      <div className="stack">
        <Card title="Detection engine">
          <div className="form pad">
            <ModeSelect />
            <div className="inline between">
              Behavior and timing
              <Toggle
                label="Behavior and timing"
                checked={p.behavior}
                disabled={!!stream.live}
                onChange={() => toggle("behavior")}
              />
            </div>
            <p>
              {stream.live ? "Stop monitoring to change this setting. " : ""}
              Flag unusual sign-ins, access patterns and bursts of activity.
              Timed checks use event timestamps. Each upload starts a new
              history.
            </p>
            {p.mode === "hybrid" && data.models.length > 1 && (
              <>
                <Picker
                  label="Optional model pair for Hybrid"
                  options={data.models}
                  value={p.model}
                  change={change("model")}
                  disabled={!!stream.live}
                />
                <p>
                  {p.model === "Built-in"
                    ? "Built-in combines Advanced ML with context rules."
                    : format(data.trees) +
                      " trees · " +
                      format(data.features) +
                      " TF-IDF features added to Hybrid."}
                </p>
              </>
            )}
            <Btn onClick={() => go(8)}>
              Model performance <ChevronRight />
            </Btn>
            <details className="providerInfo">
              <summary>
                AI Forensics ·{" "}
                {data.providers.map(providerLabel).join(" / ") ||
                  "No language model available"}
              </summary>
              <p>
                {data.providers.includes("Local Qwen") && "Local Qwen works offline. "}
                Cloud AI requires a registered account
                and asks for confirmation before sending log excerpts.
                {!data.hosted && !u.guest && !data.providers.includes("OpenRouter") && (
                  <>
                    {" "}
                    To enable Cloud AI, set{" "}
                    <span className="mono">OPENROUTER_API_KEY</span> in the
                    private .env file.
                  </>
                )}
              </p>
            </details>
          </div>
        </Card>
        <Card title="Workspace preferences">
          <div className="form pad">
            <div className="inline">
              {picker("theme", "Appearance", ["Dark", "Light"])}
              {picker("accent", "Accent", ["Violet", "Blue", "Mint"])}
              {picker("scale", "Scale (%)", [90, 100, 110, 120])}
            </div>
            {[
              ["motion", "Ambient motion"],
              ["compact", "Compact navigation"],
              ["desktop", "Browser alerts"],
              ["sound", "Alert sound"],
              ...(u.guest ? [] : [["mail", "Critical email alerts"]]),
            ].map(([k, label]) => (
              <div key={k} className="inline between">
                {label}
                <Toggle
                  label={label}
                  checked={p[k]}
                  onChange={() => toggle(k)}
                />
              </div>
            ))}
            <p>
              Browser alerts and sound require an open tab. Email uses a
              configured SMTP account.
            </p>
          </div>
        </Card>
      </div>
      <div className="stack">
        <Card title="Account" tools={<Btn onClick={logout}>Sign out</Btn>}>
          {u.guest ? (
            <Blank>
              Guest limits are 5,000 logs (8 MiB), 10 rules and 20 reports (24
              MiB). Sign in for larger imports, backups and Cloud AI.
            </Blank>
          ) : (
            <form
              className="pad form"
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget,
                  body = Object.fromEntries(new FormData(form));
                if (e.nativeEvent.submitter.value === "delete") {
                  if (
                    !confirm(
                      "Permanently delete your account and all workspace data?",
                    )
                  )
                    return;
                  body.delete = true;
                }
                run(async () => {
                  await api("account", body);
                  if (body.delete) window.location.reload();
                  else
                    form.elements.password.value = form.elements.new.value = "";
                }, "Account updated");
              }}
            >
              <p>{u.email}</p>
              <Input label="Name" name="name" required defaultValue={u.name} />
              <Input
                label="Current password"
                name="password"
                required
                type="password"
                autoComplete="current-password"
              />
              <Input
                label="New password (optional)"
                name="new"
                type="password"
                autoComplete="new-password"
                minLength={15}
                placeholder="At least 15 characters"
              />
              <div className="inline wrapButtons">
                <button className="btn primary">Save changes</button>
                <button className="btn danger" value="delete">
                  Delete account
                </button>
              </div>
            </form>
          )}
        </Card>
        <Card title="Data management">
          <div className="pad stack">
            {data.quota && (
              <div className="workspaceQuota">
                <div className="inline">
                  <strong>Workspace storage</strong>
                  <span>{(data.quota.bytes / 1048576).toFixed(1)} of {data.quota.max_bytes / 1048576} MiB</span>
                </div>
                <progress aria-label="Workspace storage" max={data.quota.max_bytes} value={data.quota.bytes} />
                <small>
                  {format(data.quota.logs)} / {format(data.quota.max_logs)} logs ·{" "}
                  {data.quota.reports} / {data.quota.max_reports} reports ·{" "}
                  {data.quota.rules} / {data.quota.max_rules} rules
                </small>
              </div>
            )}
            {!u.guest && (
              <a href="/api/backup" className="btn">
                <Database />
                Download SQLite backup
              </a>
            )}
            <Btn
              onClick={() =>
                download(
                  "ai-lad-config.json",
                  JSON.stringify(p, null, 2),
                  "application/json",
                )
              }
            >
              Export settings
            </Btn>
            <label className="btn">
              Import settings
              <input
                hidden
                type="file"
                accept=".json"
                onChange={(e) => {
                  const f = e.target.files[0];
                  e.target.value = "";
                  if (f)
                    run(async () => {
                      const obj = JSON.parse(await f.text());
                      await api("settings", { ...obj, mail: p.mail });
                    }, "Settings imported");
                }}
              />
            </label>
            {!u.guest && (
              <p>
                Backups include this workspace’s raw logs, reports, rules,
                blocks and settings. Passwords, recovery codes and sessions are
                excluded.
              </p>
            )}
            <button
              className="btn danger"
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
        </Card>
      </div>
    </div>
  );
}
let audio;
export function beep() {
  try {
    audio ??= new AudioContext();
    audio.resume();
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.connect(gain);
    gain.connect(audio.destination);
    gain.gain.value = 0.05;
    osc.frequency.value = 620;
    osc.start();
    osc.stop(audio.currentTime + 0.12);
  } catch {}
}
