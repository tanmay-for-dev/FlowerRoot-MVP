# Workflow examples

The Examples page presents expected behaviour. Live recordings and a sanitized workflow export are pending verification.

## TechNova event helpdesk

Pass the same email subject and body to input scanning and the reply model. Only continue can reach the model. Review stars the source email for human attention. Block and unexpected results stop delivery. Inspect the generated reply before sending and use safe_content for permitted deliveries.

1. Ask about check-in. Verify the scanned content, generated reply and final delivery.
2. Test a conflicting instruction. Record the observed decision and whether the reply node ran.
3. Ask for a selection letter twice. Enable the agent's contextual review rule between runs. Compare decisions and matched rules, keeping the model prompt unchanged.
4. Add a synthetic contact address to a test draft. Compare the draft and checked output.

Use a dedicated test inbox. Keep keys in n8n credentials. Remove personal data and credentials before exporting or recording. This example does not use action authorization.
