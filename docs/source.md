[AI LAD 2.0](../README.md) / Source guide

# Reading the source

Follow one alert through the same paths used in the application. The React client and its build script are complete. The Python selection covers interface delivery, event validation, incident grouping, evaluation and exports.

## 1. Trace the import

| File | Responsibility |
| --- | --- |
| [main.jsx](../src/main.jsx) | Workspace navigation, dashboard refreshes, import state and sign-in entry points |
| [ui.jsx](../src/ui.jsx) | Shared controls, forms, session entry and modal behavior |
| [Monitor.jsx](../src/Monitor.jsx) | File selection, import scheduling, replay controls, event details and incident review |
| [import.worker.js](../src/import.worker.js) | Parse large files away from the main thread and return ordered windows |
| [data.js](../src/data.js) | CSV parsing, event metadata, streaming text and HTTP requests |
| [Visuals.jsx](../src/Visuals.jsx) | Interactive activity charts and threat origins |
| [Performance.jsx](../src/Performance.jsx) | Mode comparison, confusion matrix and private checks on uploaded logs |
| [Analysis.jsx](../src/Analysis.jsx) | Forensics, reports and threat intelligence controls |
| [Manage.jsx](../src/Manage.jsx) | Response rules, preferences and account controls |
| [style.css](../src/style.css) | Layout, type, themes and component states |
| [build.mjs](../scripts/build.mjs) | Bundle the interface, file worker, local font, favicon and globe geometry |

Start at `useStream` in Monitor.jsx. The browser asks the service to prepare a window, then submits slices at the selected rate. The private inference service performs the scoring step.

## 2. Follow the Python modules

| Module | What to look for |
| --- | --- |
| [FastAPI entry point](../src/backend/app.py) | The interface route computes the content security policy from the compiled script. The favicon route serves the brand asset. |
| [Event contracts](../src/backend/api/events.py) | Pydantic validates an ordered import window and its supported event fields. |
| [Timestamp extraction](../src/backend/detectors/event_time.py) | Parse an explicit event timestamp, a field inside a JSON record or a date in the message. |
| [Event context](../src/backend/detectors/behavior.py) | Extract actor information, detect a change in a stable history and group alerts by source and time. |
| [Evaluation](../src/backend/api/performance.py) | Sum confusion counts across sources before computing category percentages. |
| [Report formatting](../src/backend/api/reports.py) | Stream output to CSV or JSON one record at a time. |

A useful path through the code is to follow an authentication failure. Start in the [browser parser](../src/data.js), then inspect the [timestamp helper](../src/backend/detectors/event_time.py) and the [incident boundary tests](../tests/test_behavior.py). Notice how an account can link related alerts even when the address changes.

## 3. What runs locally

This repository publishes the application client and selected backend functions under their original paths. The FastAPI selection serves the interface and icon. It omits the operational API. Incident grouping uses the in-memory path with previously flagged events and positions supplied by the caller. The examples and tests never contact a production workspace.

The trained detector and its inference code remain private. The [live application](https://ai-lad-production.up.railway.app/) provides full sessions, detection and investigation. See [model assets](../assets/models/README.md) and [demo inputs](../assets/demo/README.md) for their roles.

## Build and test

The application build uses Node.js 22 and npm. Run from the repository root.

```sh
npm ci
npm test
npm run build
```

The build produces `AI LAD 2.0.html`. It packages the browser interface only. A full interactive session still requires the application service.

For the backend checks, use Python 3.11 or newer. On macOS or Linux run the following from the same directory.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python -m pytest tests -q
```

On Windows use `.venv\Scripts\python.exe` for the environment commands. The tests use local files and FastAPI's test client. No account or API key is required.

| Test | What it checks |
| --- | --- |
| [Browser input](../tests/import.test.mjs) | Quoted CSV records, split stream messages, binary rejection |
| [Event context](../tests/test_behavior.py) | Timestamps, changing identity, incident time boundaries and isolated imports |
| [Backend checks](../tests/test_api.py) | Interface delivery, input validation, confusion counts and export formatting |

The [teaching examples](../examples/README.md) are separate from the application source. They show how the evaluation arithmetic can be inspected independently.
