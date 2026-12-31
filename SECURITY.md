# Security policy

## Report a vulnerability privately

Use [GitHub’s private reporting form](https://github.com/dhanushpavann/AI-LAD-2.0-Web/security/advisories/new) for a suspected vulnerability in AI LAD 2.0. Please keep the details out of public issues, pull requests and screenshots.

Include the following where possible.

- The affected feature and the release tag, commit or date you observed the issue.
- The expected behavior, what happened and the potential impact.
- The smallest example that demonstrates the problem using synthetic log entries and a workspace you control.

Remove credentials, session cookies, recovery codes, personal data and private network details. If a credential was exposed, revoke or rotate it at the provider. A report never needs the credential itself.

## Scope

Reports are welcome for the public React client, the published Python modules and the hosted AI LAD 2.0 application. The current version on `main` is the maintenance target. The [original desktop application](https://github.com/dhanushpavann/AI-LAD-Lightweight-Log-Anomaly-Detection-System-with-Hybrid-Detection-and-LLM---Assisted-Analysis) has a separate codebase.

Use local tests where possible. On the hosted demo, stay within your own workspace and avoid disruptive tests, bulk traffic and access to other users’ data. If you encounter someone else’s information, stop and report where it appeared without copying it.

See [Security and privacy](docs/security.md) for guest sessions, data retention and optional cloud analysis. For ordinary bugs, [open an issue](https://github.com/dhanushpavann/AI-LAD-2.0-Web/issues/new) with a sanitized example.
