# How FlowerRoot checks a workflow

A support assistant receives an email, reads it and proposes a reply. The email is untrusted input. The draft is model output. Creating a draft in a mailbox is a separate action. Each step has a different question, so FlowerRoot exposes three independent checks.

| Checkpoint | Question | Implementation |
| --- | --- | --- |
| Scan | Does this input try to change the task or match an agent rule? | [Scanner](../backend/engines/scanner.py), [context analysis](../backend/services/gemini_context.py) |
| Inspect output | Does this text contain a protected marker, a recognizable secret or an address to mask? | [Output guard](../backend/engines/output_guard.py) |
| Authorize | Does this exact draft fit the agent's mailbox and recipient policy? | [Action engine](../backend/engines/engine.py) |

The application decides where to insert each check. FlowerRoot has no connection to the mailbox. A workflow that ignores a decision can still send an email.

## One authenticated request

1. The caller sends the agent key and the proposed input, output or action to [FastAPI](../backend/app/main.py).
2. The [decision store](../backend/services/decision_store.py) resolves the key to an agent and its active policy. The name in the request must match that agent.
3. The selected engine evaluates the request. Authorization also inspects an otherwise permitted draft body. A draft that needs redaction goes to review.
4. The service records decision metadata in PostgreSQL. The caller checks the HTTP status and the returned verdict before proceeding. Each checkpoint has its own trace ID.

## What changes when a policy changes?

An event helpdesk can answer a question about check-in while routing requests for individual acceptance letters to a person. The owner can add a topic rule for that request without changing the assistant's instructions.

- **Phrase rules** search normalized input for a substring. They work locally.
- **Topic rules** use Gemini to classify requests by meaning. FlowerRoot checks the quoted evidence against the input and applies the rule's configured action.
- **Category escalation** promotes selected findings to a block. Owner rules cannot turn a built-in block into permission.
- **Protected markers** block matching output. Use synthetic labels to test them.

The [policy service](../backend/services/security_policy.py) validates the settings. Saving creates a new active version. Earlier events retain the version used at evaluation time. Paused rules are excluded from matching.

## Runtime surfaces

| Surface | Identity and state |
| --- | --- |
| Public Playground | Guided scenarios and custom scans. The web app keeps demo history in the browser session. |
| Workspace and dashboard | Supabase user session. The [account API](../backend/app/accounts.py) checks ownership for agent, key, policy and history requests. |
| Workflow | Agent bearer key. Authenticated checks write events for that agent. |
| Local simulator | Fixed sample policy, no account or persistent history. |

See the [integration guide](integration.md) for request bodies and [limitations](limitations.md) for failure handling and data boundaries.
