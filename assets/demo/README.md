[AI LAD 2.0](../../README.md) / Demo inputs

# Demo inputs

The [live application](https://ai-lad-production.up.railway.app/) offers three masked historical samples from [Loghub](https://github.com/logpai/loghub). Each contains 2,000 events. The browser imports them through the same file parser used for uploads.

| Sample | Question to investigate |
| --- | --- |
| Windows | Which component generated the servicing errors? |
| OpenSSH | Do several failed sign-ins belong to one account or one source? |
| Apache | Which server errors recur around a worker restart? |

Raw CSV files are excluded from this repository. The [walkthrough](../../docs/walkthrough.md) follows an OpenSSH incident. The [research notice](../../demo/LOGHUB-LICENSE.txt) and [source notes](../../docs/sources.md#loghub) describe the underlying data.
