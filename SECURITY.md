# Security

FlowerRoot is under development. Evaluate it with synthetic data in isolated workflows. See [current limits and data handling](docs/limitations.md).

## Report a suspected vulnerability

Use **Report a vulnerability** on the [repository Security tab](https://github.com/tanmay-for-dev/FlowerRoot-MVP/security) if that option is available. Otherwise, request a private reporting channel from [the maintainer](https://github.com/tanmay-for-dev) without sharing technical details publicly.

In a private report, include the affected component, commit if known, expected behavior, observed behavior and a minimal reproduction using synthetic data. Remove tokens, database URLs, account identifiers and real messages. Keep sensitive reports out of public issues and pull requests.

## If a key is exposed

Revoke the agent key in the workspace, replace it in the affected workflow and review recent agent activity. Rotate any exposed provider or database credentials with their issuing service. Removing a screenshot or commit alone leaves the credential usable.

## Integration boundaries

- Keep workflow credentials on the server. The browser needs only public configuration and the signed-in user's session.
- Check the exact input, action or reply used downstream. Recheck after editing.
- Stop on timeouts, missing decisions and unexpected results. Handle review outside the automated delivery path.
