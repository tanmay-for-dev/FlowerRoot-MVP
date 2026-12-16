# Current limits

FlowerRoot is an experimental service for evaluation with synthetic data. Avoid sensitive data, production traffic and commercially critical workflows.

## What a verdict means

- A scan can miss a manipulation attempt or flag an ordinary message. A `continue` result only describes the submitted content. It says nothing about documents retrieved later.
- Phrase matching cannot recognize every paraphrase. Gemini can misclassify intent even when its evidence is a genuine quote. If a policy requires context and it is unavailable, hold the request for review unless already blocked.
- Output inspection covers selected plain-text patterns and protected markers. It cannot verify facts, detect every secret or inspect attachments. A false acceptance letter could pass an output check.
- Authorization currently permits only a scoped `create_draft` action. It cannot authorize arbitrary tools or identify a sender's business role.
- Review is a decision returned to the caller. The integrating application must arrange human review. An event records a check, not whether a tool ran or a message was delivered.

## Where data goes

The API receives the submitted text. With Gemini enabled, eligible input checks can send the task, source, content, agent purpose and active topic descriptions to the provider. Public custom scans require opt-in for that request. Authenticated scans use server configuration.

Decision history stores metadata such as trace IDs, rule names, categories and policy versions. Responses can include excerpts and checked text. Keep sensitive details out of rule names, logs, screenshots and workflow execution histories.

See [security reporting](../SECURITY.md) and [workflow handling](integration.md).
