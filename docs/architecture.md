[AI LAD 2.0](../README.md) / Architecture

# Keeping analysis independent of playback

The desktop prototype read and scored logs on one machine. For a browser application, a file may be large, the connection may be slow and an analyst may pause halfway through. The design separates the work needed for a verdict from the rate at which events appear.

![Architecture of the browser, Railway service, PostgreSQL and optional cloud provider](../diagrams/architecture.svg)

## The path of one import

1. **Read.** The browser accepts an uploaded file, pasted text, a watched file, a compatible HTTP stream or a demo. A worker parses uploaded CSV records away from the interface thread. It keeps quoted fields together and carries timestamps and supported metadata alongside the message.
2. **Prepare.** For file replay, the client asks the backend to score a window in source order. The service keeps compact results with a temporary reference tied to the workspace, import and detector settings.
3. **Commit.** The browser submits the next ordered slice. The service verifies the expected position and message fingerprints, updates behavioral history and writes the records. Replaying a batch out of order would invalidate the context used for scoring.
4. **Investigate.** The service links related alerts. The browser refreshes its charts and paginated views over HTTP. It can ask for a single record when an analyst opens the evidence panel.
5. **Review.** Priority, notes, status and analyst feedback live alongside the original verdict. A review changes the investigation record without silently changing the model.

## Why the application has two clocks

| Clock | Source | What it controls |
| --- | --- | --- |
| Event time | Parsed log timestamp | Historical charts and timed event relationships |
| Ingestion time | Server clock when a record arrives | Recent activity and live events that lack timestamps |

For undated file imports the system uses record order to group nearby alerts. Changing playback speed should never make a five-minute source interval look like five seconds of suspicious activity.

## Live inputs

The React client uses the Fetch API and periodic refreshes. It supports compatible HTTP text streams and server-sent events. The application does not require a WebSocket connection. Stream access depends on browser origin rules. Watching a local file requires a compatible browser and explicit permission.

A true stream only exposes the events received so far. A batch can use nearby messages later in the same window. That difference matters when interpreting [offline detection results](performance.md).

## Why one service?

FastAPI serves the compiled React interface and the API from the same HTTPS origin. Running one worker keeps temporary replay state, request counters and model memory together. PostgreSQL preserves committed records. A restart can interrupt an unfinished replay. Moving to several workers would require shared replay coordination and shared request limits.

[Next · Detection design](machine-learning.md)
