# Set up a FlowerRoot workspace

If you're using the hosted service, sign in at [FlowerRoot](https://flowerroot.vercel.app/workspace) and skip to **Connect an agent**. For a private development setup, use a separate Supabase project and synthetic data.

## Run your own API

1. Apply the SQL files in [supabase/migrations](../supabase/migrations) in filename order. The [demo seed](../supabase/demo/setup.sql) is only for the separate [database verification exercise](supabase.md).
2. In Supabase Auth, configure your web app's site URL and allow the exact confirmation and recovery callback, such as `http://127.0.0.1:3000/dashboard`. Check that your test inbox receives the confirmation.
3. Copy [.env.example](../.env.example) to `.env` at the repository root. Supply the database connection, matching Supabase URL and publishable key, and the exact frontend origin. The database role must support membership checks, agent and policy management, key creation and revocation, and event reads and writes.
4. In an activated Python 3.12 virtual environment, run these commands from the repository root.

```sh
python -m pip install -r requirements.txt
python -m pip install python-dotenv
python -m uvicorn main:app --env-file .env --host 127.0.0.1 --port 8765
```

The `--env-file` option loads the local file explicitly. Hosted deployments can set the same variables directly. The Render service starts `uvicorn main:app --host 0.0.0.0 --port $PORT` from the root. `GET /health` confirms that the process answers. It does not check the database or Gemini.

5. Follow the [frontend setup](../frontend/README.md). Override **all three** client settings to avoid mixing the hosted project with a local API. Use the same Supabase project on both sides.

## Connect an agent

1. Create an agent. The saved name uses letters, digits, underscores and hyphens and starts with a letter or digit. Email draft authorization is optional. An empty recipient list permits no drafts.
2. Generate a key and store it immediately in your workflow's credential manager. The full key is shown once. The database holds a digest and a display prefix.
3. Make a [scan request](integration.md) and check that its trace appears in the selected agent's events. A Playground request will not populate this history.
4. Try a phrase rule on a dedicated test agent. Save it, preview a matching message, then run a fresh authenticated scan. The preview evaluates the saved policy without writing a live event.
5. Revoke the disposable key and confirm a new request with it fails. To rotate an active integration, verify the replacement before revoking the old key.

## Two kinds of credentials

| Caller | Bearer credential | Agent identifier |
| --- | --- | --- |
| Web workspace, `/account/*` | Supabase user access token | Agent UUID in resource paths |
| Workflow, `/v1/*` | Agent key | Saved agent name in `agent_id` for POST requests |

Under `/account/agents`, use GET to list and POST to create. For a specific agent, append `/{agent_id}` followed by the suffix below.

| Suffix | Operations |
| --- | --- |
| `/keys` | GET key metadata or POST a new key |
| `/keys/{key_id}` | DELETE to revoke |
| `/events` | GET recent decisions, 50 by default and up to 100 |
| `/policy` | GET the active settings or POST an update with the current version |
| `/policy/preview` | POST `task` and `content` to evaluate the saved input policy |

If a policy version is stale, reload the active settings and reconcile the changes before saving. For an isolated deployment check, verify that a second test account cannot access the first account's resources.
