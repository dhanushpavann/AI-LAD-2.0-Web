[AI LAD 2.0](../../README.md) / [Reports](../README.md) / Verification

# Release verification

## Hosted application

The full release passed 89 tests with a disposable PostgreSQL database, including checks at 10,000, 50,000 and 110,000 events. Those workloads used separate test limits. See the [controlled memory measurements](../../docs/deployment.md#what-the-memory-budget-changed) for the hardware, timing and storage context.

The browser checks below used the default Advanced ML mode. Each run started with the same sample in the same order.

| Sample | Input events | Instant alerts | Replay alerts |
| --- | ---: | ---: | ---: |
| Windows | 2,000 | 808 | 808 |
| OpenSSH | 2,000 | 1,390 | 1,390 |
| Apache | 2,000 | 539 | 539 |

These checks compare counts across playback modes. They cannot establish correctness against attack labels. The [held-out evaluation](../../docs/performance.md) measures that separately.

## Public source checks

The public client build matched the released interface byte for byte when built with the same toolchain. The public tests exercise the browser parser, timestamp extraction, correlation, input validation, metrics and table exports. They run without external accounts, model files or production network calls.

Follow the [build and test commands](../../docs/source.md#build-and-test) to repeat the public checks.
