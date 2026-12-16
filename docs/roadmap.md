# FlowerRoot roadmap

These are development priorities. Timing and scope may change. See the [changelog](../CHANGELOG.md) for completed work.

## Next

- Publish a sanitized n8n helpdesk workflow with reproducible checks for normal requests, review, blocking and redaction. Verify that stopped requests never reach delivery.
- Record short workflow walkthroughs for the Examples page. Show the submitted text, returned decision and downstream result using synthetic data.
- Expand test cases for paraphrased requests, benign lookalikes and provider failures. Record misses as well as false alarms.

## Later

- Add a LangChain example that keeps the same policy checks around model calls.
- Extend action authorization beyond mailbox drafts. Define the arguments, permissions and failure cases for each supported action before enabling it.
