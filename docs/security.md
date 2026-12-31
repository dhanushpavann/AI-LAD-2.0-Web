[AI LAD 2.0](../README.md) / Security and privacy

# Where the data goes

The hosted demo processes logs on a server. For a portfolio visit, use the included samples. Raw messages can contain personal data, credentials and internal infrastructure names. Only submit data you are authorized to share with the service.

## Workspace lifecycle

| Action | Consequence |
| --- | --- |
| Start as a guest | The server creates a separate temporary workspace with a 5,000-log and 8 MiB log limit. |
| Close a tab | The workspace can remain on the server until the guest session expires. |
| Leave a guest session idle | Access expires after 30 minutes of inactivity. Automatic dashboard refreshes do not count as user activity. |
| Keep using a guest session | Its absolute lifetime is two hours. The running service checks for expired workspaces every five minutes. |
| Sign out as a guest | The application deletes the guest workspace and linked records from its active database. |
| Sign out of a registered account | The session ends. The workspace remains available for the next sign-in. |

Deletion from the active application database does not remove downloaded exports or imply immediate erasure of infrastructure backups.

## Controls in the application

- The backend verifies credentials against Argon2 password hashes. It keeps session state server-side and uses Secure, HttpOnly and SameSite cookies on the hosted service.
- Requests are checked against the expected host and origin. The authenticated workspace determines which rows a user can access.
- Replay state belongs to a specific import and session context. Ordered ingestion and quota checks help prevent concurrent writes from overspending the same capacity.
- The application uses a restricted database login and verifies the PostgreSQL server certificate. Administrative migrations use a separate workflow.
- Request limits cover sensitive operations and bulk processing. Guest accounts cannot send cloud prompts, invoke external actions or download full workspace backups.

## Optional AI Forensics

The detector scores events inside the backend. An eligible signed-in user can separately request a cloud explanation. The confirmation step describes what will be sent. A selected event uses its own excerpt. A broader query can send up to 20 selected excerpts with context. The service masks common sensitive patterns before transfer, but unusual identifiers can survive.

The local configuration can run Qwen on compatible hardware. The hosted service does not run that local model. A model-generated explanation is a lead to check against the source logs.

## Operational boundaries

A block inside AI LAD affects processing in this application. It does not configure an external firewall. Demo imports skip response automations and email. Approximate country information is context for an investigation, never proof of who performed an action.

This is a project demonstration, with no claim of compliance certification or continuous security monitoring. Avoid including private logs, account information or exploit details in public issue reports.

[Next · Deployment](deployment.md)
