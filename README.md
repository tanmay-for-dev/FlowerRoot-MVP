# FlowerRoot

Runtime guardrails for AI agents and LLM workflows.

An event helpdesk should answer “What do I bring to check-in?” A request for an official acceptance letter looks just as ordinary, but it may need a human decision. A reply could also include an internal address that should never reach the sender.

FlowerRoot helps developers check for prompt injection, apply rules specific to each agent and inspect generated text before delivery. The workflow receives a decision it can act on at each step.

[Try the Playground](https://flowerroot.vercel.app/playground) · [Read the docs](https://flowerroot.vercel.app/docs) · [Connect a workflow](docs/integration.md)

> **Experimental.** Use synthetic data in test workflows. FlowerRoot has not been validated for commercially critical use. Read the [current limitations](docs/limitations.md).

## Three independent checks

| When | API | What the workflow does |
| --- | --- | --- |
| Before a model reads external text | `POST /v1/scan` | Proceed only on `recommendation: continue`. Hold for review or stop otherwise. |
| Before delivering generated text | `POST /v1/inspect-output` | Use only `safe_content` on `allow` or `redact`. |
| Before creating a mailbox draft | `POST /v1/authorize` | Execute the exact draft only on `decision: allow`. Other tools are currently denied. |

FlowerRoot returns decisions. Your application enforces them. If a check fails or its response is incomplete, stop automatic processing.

## Try it with an agent

1. Create a test agent in the [workspace](https://flowerroot.vercel.app/workspace). Generate a key and put it in your workflow's credentials.
2. Add a phrase rule for `acceptance letter` with the action `review`. Preview the saved rule with a sample enquiry.
3. [Send a scan request](docs/integration.md) with the saved agent name and key. Compare a check-in question with a request for an acceptance letter.
4. Open the [dashboard](https://flowerroot.vercel.app/dashboard) to compare decisions and policy versions. Playground activity stays separate from authenticated agent history.

Phrase rules use local matching. Optional Gemini analysis supports topic rules that can recognize different wording. Output inspection and draft authorization use deterministic checks. See [how the engines work](docs/architecture.md).

## Run the local demo

From the repository root with Python 3.12, start the simulator. It uses the standard library and a [sample mailbox policy](backend/engines/policy.json). No sign-in, database or model key is needed.

```sh
python -m backend.local
```

In another terminal at the same location, run the Python example.

```sh
python -m examples.python.demo
```

One internal draft should reach the mock tool. The other three actions stop. No email is sent. Open the [guided scenarios](http://127.0.0.1:8765/how-it-works) or import the [Postman collections](examples/postman). Stop the simulator before using the same port for FastAPI.

## Project guide

| Goal | Start here |
| --- | --- |
| Run the full app | [Backend and accounts](docs/account-integration.md) · [Web app](frontend/README.md) · [Supabase verification](docs/supabase.md) |
| Test a workflow | [Request examples](docs/integration.md) · [Helpdesk test plan](docs/workflow-examples.md) |
| Compare detection results | [Playground checks](docs/custom-playground.md) · [Optional Gemini experiment](docs/ai-studio.md) |
| Explore the implementation | [API](backend/app) · [Engines](backend/engines) · [Services](backend/services) · [Frontend](frontend) |
| Verify changes | [Tests](tests) · [Database scripts](scripts) · [Migrations](supabase/migrations) |

[Roadmap](docs/roadmap.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)
