# Changelog

This log covers the public AI LAD web repository. Release tags identify the published code and documentation. The hosted service can change independently.

## 2.0.0 · First public web release

### From desktop to web

- Moved the investigation workspace from CustomTkinter to React. The web application uses FastAPI for event processing and PostgreSQL for hosted workspaces.
- Added timestamp-based replay, a threat globe, incident timelines and analyst feedback. The [dashboard comparison](README.md#from-desktop-to-web) shows the changes alongside the original application.
- Added three detection modes and an interactive comparison of operating system, authentication and application logs. The [evaluation report](docs/performance.md) covers held-out results and limitations.

### Published source and documentation

- Published the React client, import worker and build script alongside selected Python modules for serving the client, validating events, grouping alerts, calculating metrics and exporting reports.
- Added the [source guide](docs/source.md), [illustrated PDF](AI-LAD-Documentation.pdf), recorded [OpenSSH investigation](docs/walkthrough.md) and [reproducible metric calculations](examples/README.md).
- Added [automated checks](https://github.com/dhanushpavann/AI-LAD-2.0-Web/actions/workflows/ci.yml) for the public build and tests, plus a [private reporting channel](SECURITY.md).

The public package excludes the hosted account service, database configuration, trained models and inference code. Use the [live application](https://ai-lad-production.up.railway.app/) for end-to-end analysis.
