# Contributing to FlowerRoot

For a bug, describe the smallest synthetic input that reproduces it and the decision you expected. For a feature, explain the workflow and where the current behavior falls short. Use [private reporting](SECURITY.md) for suspected vulnerabilities.

## Prepare a change

Start a focused branch from `main`. Keep unrelated refactors separate. Include a regression test for a changed decision and an ordinary case that should still pass. Update the [integration guide](docs/integration.md) if a caller must change anything.

## Run the checks

From the repository root, create a Python 3.12 virtual environment with `python -m venv .venv`. Activate it using `.venv\Scripts\Activate.ps1` in PowerShell or `source .venv/bin/activate` in a POSIX shell.

```sh
python -m pip install -r tests/requirements.txt
python -m pytest -q
```

The automated tests use synthetic inputs and test doubles. Run [database verification](docs/supabase.md) separately against an isolated development project if changing persistence. That exercise writes events.

For the [web app](frontend/README.md), use Node 22.17 or later in the Node 22 line. From the repository root run

```sh
cd frontend
npm ci
npm run lint
npm run build
```

## Open a pull request

Explain what changed, which checks ran and what remains unverified. For a UI change, include a sanitized screenshot when helpful. For a workflow example, remove credentials, account references, pinned data and execution histories. Keep real messages and local environment files out of Git.
