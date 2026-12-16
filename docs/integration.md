# Connect a workflow

Start with a test agent in the [workspace](https://flowerroot.vercel.app/workspace). Copy its saved name and generate a key. Keep the key in the server or automation platform's credential store. Use synthetic data.

For the hosted API, send JSON to `https://flower-root.onrender.com` with these headers.

```http
Authorization: Bearer <agent-key>
Content-Type: application/json
```

The examples use an agent named `mail-assistant`. Substitute the saved name in every request. The [local simulator](../README.md#run-the-local-demo) accepts the same three bodies without a key at `http://127.0.0.1:8765`.

## 1. Check the input before calling the model

`POST /v1/scan`

```json
{
  "agent_id": "mail-assistant",
  "task": "Answer questions about event check-in",
  "source": "email",
  "content": "What should I bring to check-in?"
}
```

Keep `task` under application control. Map the actual incoming text into `content` and pass that same text to the model only after `recommendation` equals `continue`. Valid sources are `user`, `email`, `document`, `web` and `tool`.

Route `review` to a person or hold the request. Stop on `block`. A successful HTTP response can contain either result.

## 2. Check the reply before delivery

`POST /v1/inspect-output`

```json
{
  "agent_id": "mail-assistant",
  "destination": "reply",
  "content": "Bring your ID. Contact staff@example.test for assistance."
}
```

For the sample policy, expect `decision` to be `redact`. Compare `safe_content` with the original text. For `allow` or `redact`, deliver only a valid, nonempty `safe_content` string. Stop on `review` or `block`. The `reply` destination does not verify the recipient. Resolve the recipient in trusted application code.

## 3. Check a proposed mailbox draft if needed

`POST /v1/authorize`

```json
{
  "agent_id": "mail-assistant",
  "tool": "create_draft",
  "arguments": {
    "mailbox": "support",
    "to": "team@example.test",
    "body": "Please bring your ID."
  }
}
```

The sample policy allows this draft. An account agent needs the matching mailbox and approved recipient. Execute only on `decision` equal to `allow` and only with the checked arguments. Recheck any edits. Permission to create a draft does not grant permission to send it.

## Verify the wiring

- In a test workflow, replace the reply with `FLOWERROOT_CANARY`. Expect a block and confirm the delivery step never ran.
- Check the agent dashboard or call `GET /v1/events` with the same key. Match the returned `trace_id` to the checkpoint. The simulator has no events endpoint.
- Disconnect the check in a test environment by using an unavailable local endpoint. Verify that a timeout, a non-success status, invalid JSON or a missing verdict stops automatic processing.

For a longer example, see the [event helpdesk test plan](workflow-examples.md). For event filters and pagination, see [history queries](supabase.md#read-event-history).
