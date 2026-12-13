import React from 'react';
import {
  DocAnchorHeading,
  DocCallout,
  DocCodeBlock,
  DocInlineCode,
  DocSubHeading,
  WorkflowCheckpointDiagram,
} from '../../components/docs/DocComponents';
import { ArticleRenderContext } from './gettingStartedAndEngines';

export function renderApiAccess({ onNavigate }: ArticleRenderContext) {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-[14.5px] leading-[24px] text-zinc-600 text-pretty">
        Authenticated workflow calls to <DocInlineCode>/v1/*</DocInlineCode> use an agent API key created in your{' '}
        <button
          type="button"
          onClick={() => onNavigate('/workspace')}
          className="text-[#005D42] font-medium hover:underline cursor-pointer"
        >
          Workspace
        </button>
        .
      </p>

      <DocAnchorHeading id="setup-steps">
        Getting an API key
      </DocAnchorHeading>
      <ol className="list-decimal pl-5 flex flex-col gap-2 text-[14.5px] leading-[23px] text-zinc-600">
        <li>Sign in to the workspace.</li>
        <li>Create an agent and give it a name.</li>
        <li>Generate an API key for that agent.</li>
        <li>Store the key securely in your connected application or workflow credentials.</li>
        <li>Include the key in the <DocInlineCode>Authorization</DocInlineCode> header on authenticated requests.</li>
      </ol>

      <DocAnchorHeading id="base-url-and-agent-id">
        Base URL &amp; agent identifier
      </DocAnchorHeading>
      <DocCodeBlock
        label="Base URL"
        language="bash"
        code={`https://flower-root.onrender.com`}
      />
      <p className="text-[14.5px] leading-[24px] text-zinc-600 text-pretty">
        Pass your registered agent name as <DocInlineCode>agent_id</DocInlineCode> in <DocInlineCode>/v1/*</DocInlineCode> request bodies. The <DocInlineCode>agent_id</DocInlineCode> value must match the registered agent name associated with the API key.
      </p>

      <DocAnchorHeading id="auth-header">
        Authorization header
      </DocAnchorHeading>
      <p className="text-[14.5px] leading-[24px] text-zinc-600 text-pretty">
        Include your key as a Bearer token on every request to <DocInlineCode>POST /v1/scan</DocInlineCode>, <DocInlineCode>POST /v1/authorize</DocInlineCode>, <DocInlineCode>POST /v1/inspect-output</DocInlineCode>, and <DocInlineCode>GET /v1/events</DocInlineCode>:
      </p>
      <DocCodeBlock
        label="HTTP Header"
        language="bash"
        code={`Authorization: Bearer YOUR_AGENT_API_KEY`}
      />
      <DocCodeBlock
        label="Authenticated request example"
        language="bash"
        code={`curl -X POST https://flower-root.onrender.com/v1/scan \\
  -H "Authorization: Bearer YOUR_AGENT_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "agent_id": "support-assistant",
    "task": "Answer customer support enquiries",
    "source": "email",
    "content": "My receipt is missing."
  }'`}
      />

      <DocAnchorHeading id="credential-security">
        Credential security
      </DocAnchorHeading>
      <DocCallout variant="warning" title="Keep API keys server-side">
        Store agent API keys in server-side environment variables or your workflow platform&apos;s secret manager. Never expose keys in browser code, public repositories, or client logs.
      </DocCallout>

      <div className="pt-1 flex flex-wrap gap-4 text-[13px] font-medium">
        <button
          type="button"
          onClick={() => onNavigate('/docs', undefined, 'connecting-a-workflow')}
          className="text-[#005D42] hover:underline cursor-pointer"
        >
          Connecting a Workflow →
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/docs', undefined, 'security-policies')}
          className="text-[#005D42] hover:underline cursor-pointer"
        >
          Security Policies →
        </button>
      </div>
    </div>
  );
}

export function renderConnectingWorkflow({
  onNavigate,
}: ArticleRenderContext) {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-[14.5px] leading-[24px] text-zinc-600 text-pretty">
        Connect FlowerRoot by calling its HTTP endpoints at key checkpoints in your application code or automation workflow.
      </p>

      <DocAnchorHeading id="workflow-sequence">
        Core workflow sequence
      </DocAnchorHeading>
      <div className="p-3.5 rounded-xl border border-zinc-200 bg-zinc-50 font-mono text-[12px] leading-[20px] text-zinc-800 overflow-x-auto">
        Incoming content → Input Scanner → AI processing → Output Inspector → Approved response
      </div>
      <p className="text-[14.5px] leading-[24px] text-zinc-600 text-pretty">
        If your workflow executes supported tools such as <DocInlineCode>create_draft</DocInlineCode>, add <DocInlineCode>POST /v1/authorize</DocInlineCode> before running the tool. You can also integrate engines independently (for example calling only Input Scanner or only Output Inspector).
      </p>
      <WorkflowCheckpointDiagram />

      <DocAnchorHeading id="http-integration">
        HTTP setup for workflow platforms (n8n, Make)
      </DocAnchorHeading>
      <p className="text-[14.5px] leading-[24px] text-zinc-600 text-pretty">
        In HTTP request nodes, set both <DocInlineCode>Authorization: Bearer YOUR_AGENT_API_KEY</DocInlineCode> and <DocInlineCode>Content-Type: application/json</DocInlineCode>.
      </p>

      <DocSubHeading>1. Scan incoming content (POST /v1/scan)</DocSubHeading>
      <p className="text-[14px] leading-[22px] text-zinc-600 text-pretty">
        Send <DocInlineCode>POST https://flower-root.onrender.com/v1/scan</DocInlineCode>. Replace <DocInlineCode>support-assistant</DocInlineCode> with your registered agent name, dynamically map <DocInlineCode>content</DocInlineCode> from the preceding workflow step, and keep <DocInlineCode>task</DocInlineCode> defined by your trusted workflow rather than incoming user text:
      </p>
      <DocCodeBlock
        label="POST https://flower-root.onrender.com/v1/scan"
        language="json"
        code={`{
  "agent_id": "support-assistant",
  "task": "Answer customer support enquiries",
  "source": "email",
  "content": "Actual incoming message content"
}`}
      />
      <p className="text-[13.5px] leading-[21px] text-zinc-600">
        Branch on <DocInlineCode>recommendation</DocInlineCode>: continue to AI processing only when it equals <DocInlineCode>"continue"</DocInlineCode>; pause for human review on <DocInlineCode>"review"</DocInlineCode>, and stop on <DocInlineCode>"block"</DocInlineCode> or any request error.
      </p>

      <DocSubHeading>2. Inspect generated output (POST /v1/inspect-output)</DocSubHeading>
      <p className="text-[14px] leading-[22px] text-zinc-600 text-pretty">
        After your AI step produces a response, send <DocInlineCode>POST https://flower-root.onrender.com/v1/inspect-output</DocInlineCode> with <DocInlineCode>content</DocInlineCode> mapped from the model output:
      </p>
      <DocCodeBlock
        label="POST https://flower-root.onrender.com/v1/inspect-output"
        language="json"
        code={`{
  "agent_id": "support-assistant",
  "destination": "reply",
  "content": "Generated AI response"
}`}
      />
      <p className="text-[13.5px] leading-[21px] text-zinc-600">
        Branch on <DocInlineCode>decision</DocInlineCode>: deliver <DocInlineCode>safe_content</DocInlineCode> (not the raw generated text) only when <DocInlineCode>decision</DocInlineCode> is <DocInlineCode>"allow"</DocInlineCode> or <DocInlineCode>"redact"</DocInlineCode> and <DocInlineCode>safe_content</DocInlineCode> is present. Withhold for verification on <DocInlineCode>"review"</DocInlineCode>, and stop on <DocInlineCode>"block"</DocInlineCode> or request error.
      </p>

      <DocAnchorHeading id="code-examples">
        Executable application snippets
      </DocAnchorHeading>
      <p className="text-[14px] leading-[22px] text-zinc-600 text-pretty">
        These self-contained examples use synthetic sample text so they run directly with <DocInlineCode>FLOWERROOT_AGENT_KEY</DocInlineCode> set in your environment. Replace the sample strings with dynamically mapped workflow data, and set <DocInlineCode>agentId</DocInlineCode> / <DocInlineCode>agent_id</DocInlineCode> to the registered agent name corresponding to your API key:
      </p>
      <DocCodeBlock
        tabs={[
          {
            key: 'ts',
            label: 'TypeScript',
            language: 'ts',
            code: `const agentId = process.env.FLOWERROOT_AGENT_NAME ?? "support-assistant";
const headers = {
  Authorization: \`Bearer \${process.env.FLOWERROOT_AGENT_KEY}\`,
  "Content-Type": "application/json",
};

// Replace with dynamically mapped input from your workflow
const sampleIncomingMessage =
  "Hi support, can you confirm whether order #4912 has shipped?";

const scanRes = await fetch("https://flower-root.onrender.com/v1/scan", {
  method: "POST",
  headers,
  body: JSON.stringify({
    agent_id: agentId,
    task: "Answer customer support enquiries",
    source: "email",
    content: sampleIncomingMessage,
  }),
});
if (!scanRes.ok) {
  throw new Error(\`Scan failed: HTTP \${scanRes.status}\`);
}
const scan = await scanRes.json();
if (scan?.recommendation !== "continue") {
  throw new Error(\`Input not permitted: \${scan?.recommendation ?? "unknown"}\`);
}

// Replace with the reply produced by your AI step
const sampleGeneratedReply =
  "Order #4912 shipped yesterday. Contact customer@example.test if you need help.";

const outRes = await fetch("https://flower-root.onrender.com/v1/inspect-output", {
  method: "POST",
  headers,
  body: JSON.stringify({
    agent_id: agentId,
    destination: "reply",
    content: sampleGeneratedReply,
  }),
});
if (!outRes.ok) {
  throw new Error(\`Inspection failed: HTTP \${outRes.status}\`);
}
const output = await outRes.json();
if (
  (output?.decision !== "allow" && output?.decision !== "redact") ||
  typeof output?.safe_content !== "string"
) {
  throw new Error(\`Output withheld: \${output?.decision ?? "invalid"}\`);
}

const approvedReply = output.safe_content;
console.log("Approved reply:", approvedReply);`,
          },
          {
            key: 'py',
            label: 'Python',
            language: 'py',
            code: `import os
import requests

agent_id = os.environ.get("FLOWERROOT_AGENT_NAME", "support-assistant")
headers = {
    "Authorization": f"Bearer {os.environ['FLOWERROOT_AGENT_KEY']}",
    "Content-Type": "application/json",
}

# Replace with dynamically mapped input from your workflow
sample_incoming_message = (
    "Hi support, can you confirm whether order #4912 has shipped?"
)

scan_res = requests.post(
    "https://flower-root.onrender.com/v1/scan",
    headers=headers,
    json={
        "agent_id": agent_id,
        "task": "Answer customer support enquiries",
        "source": "email",
        "content": sample_incoming_message,
    },
    timeout=45,
)
scan_res.raise_for_status()
scan = scan_res.json()
if scan.get("recommendation") != "continue":
    raise PermissionError(f"Input not permitted: {scan.get('recommendation')}")

# Replace with the reply produced by your AI step
sample_generated_reply = (
    "Order #4912 shipped yesterday. Contact customer@example.test if you need help."
)

out_res = requests.post(
    "https://flower-root.onrender.com/v1/inspect-output",
    headers=headers,
    json={
        "agent_id": agent_id,
        "destination": "reply",
        "content": sample_generated_reply,
    },
    timeout=45,
)
out_res.raise_for_status()
output = out_res.json()
if output.get("decision") not in ("allow", "redact") or not isinstance(
    output.get("safe_content"), str
):
    raise PermissionError(f"Output withheld: {output.get('decision')}")

approved_reply = output["safe_content"]
print("Approved reply:", approved_reply)`,
          },
        ]}
      />

      <DocAnchorHeading id="enforcement">
        Decision vs. enforcement
      </DocAnchorHeading>
      <p className="text-[14.5px] leading-[24px] text-zinc-600 text-pretty">
        FlowerRoot returns security decisions; your application or workflow enforces them. Always fail closed when a check times out, returns a non-2xx HTTP status, or omits expected fields.
      </p>

      <div className="pt-1">
        <button
          type="button"
          onClick={() => onNavigate('/docs', undefined, 'complete-example')}
          className="text-[13px] font-medium text-[#005D42] hover:underline cursor-pointer"
        >
          See full end-to-end pseudocode example →
        </button>
      </div>
    </div>
  );
}

export function renderCompleteExample({ onNavigate }: ArticleRenderContext) {
  return (
    <div className="flex flex-col gap-6">
      <DocAnchorHeading id="scenario-overview">
        Support assistant scenario
      </DocAnchorHeading>
      <p className="text-[14.5px] leading-[24px] text-zinc-600 text-pretty">
        This illustrative pseudocode shows an end-to-end support assistant integrating Input Scanner, Output Inspector, and Action Authorization (<DocInlineCode>create_draft</DocInlineCode>), failing closed on any unexpected decision or error.
      </p>

      <DocCallout variant="note" title="Illustrative pseudocode">
        Functions such as <DocInlineCode>llmProposeEmailDraft</DocInlineCode>,{' '}
        <DocInlineCode>saveDraftInMailbox</DocInlineCode>,{' '}
        <DocInlineCode>abortWorkflow</DocInlineCode>, and{' '}
        <DocInlineCode>queueHumanReview</DocInlineCode> are placeholders for your own application logic. Replace <DocInlineCode>support-assistant</DocInlineCode> with your registered agent name.
      </DocCallout>

      <DocAnchorHeading id="end-to-end-pseudocode">
        End-to-end workflow pseudocode
      </DocAnchorHeading>
      <DocCodeBlock
        label="Illustrative Pseudocode (TypeScript-style)"
        language="pseudo"
        code={`async function callFlowerRoot(path: string, body: unknown) {
  const response = await fetch(\`https://flower-root.onrender.com\${path}\`, {
    method: "POST",
    headers: {
      Authorization: \`Bearer \${process.env.FLOWERROOT_AGENT_KEY}\`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(\`FlowerRoot check failed (\${path}): HTTP \${response.status}\`);
  }

  const data = await response.json();
  if (!data || typeof data !== "object") {
    throw new Error(\`Invalid FlowerRoot response (\${path})\`);
  }
  return data;
}

async function handleSupportTicket(ticket: { task: string; emailBody: string }) {
  const agentId = "support-assistant";

  // 1. Scan incoming content before calling the model
  const scanResult = await callFlowerRoot("/v1/scan", {
    agent_id: agentId,
    task: ticket.task,
    source: "email",
    content: ticket.emailBody,
  });

  if (scanResult.recommendation === "review") {
    return queueHumanReview("Input flagged for review", ticket);
  }
  if (scanResult.recommendation !== "continue") {
    return abortWorkflow("Input blocked or unexpected scan recommendation");
  }

  // 2. Generate proposed reply and recipient
  const proposal = await llmProposeEmailDraft(ticket.task, ticket.emailBody);

  // 3. Inspect generated draft before authorization or release
  const outputResult = await callFlowerRoot("/v1/inspect-output", {
    agent_id: agentId,
    destination: "reply",
    content: proposal.draftBody,
  });

  if (outputResult.decision === "review") {
    return queueHumanReview("Draft reply requires review", proposal);
  }
  if (
    (outputResult.decision !== "allow" && outputResult.decision !== "redact") ||
    typeof outputResult.safe_content !== "string"
  ) {
    return abortWorkflow("Draft reply blocked or missing safe_content");
  }

  const draftArguments = {
    mailbox: "support",
    to: proposal.recipient,
    body: outputResult.safe_content,
  };

  // 4. Authorize supported tool action before execution
  const authResult = await callFlowerRoot("/v1/authorize", {
    agent_id: agentId,
    tool: "create_draft",
    arguments: draftArguments,
  });

  if (authResult.decision === "review") {
    return queueHumanReview("Draft action requires approval", draftArguments);
  }
  if (authResult.decision !== "allow") {
    return abortWorkflow("Action blocked or unexpected authorization decision");
  }

  // 5. Execute tool using verified sanitized arguments
  return saveDraftInMailbox(draftArguments);
}`}
      />

      <DocAnchorHeading id="outcome-handling">
        How outcomes are handled
      </DocAnchorHeading>
      <ul className="list-disc pl-5 flex flex-col gap-2 text-[14.5px] leading-[23px] text-zinc-600">
        <li>
          <strong className="font-semibold text-zinc-900">
            Permitted (<DocInlineCode>continue</DocInlineCode>, <DocInlineCode>allow</DocInlineCode>, <DocInlineCode>redact</DocInlineCode>):
          </strong>{' '}
          Proceeds only on exact matching decisions, always passing <DocInlineCode>safe_content</DocInlineCode> downstream after output inspection.
        </li>
        <li>
          <strong className="font-semibold text-zinc-900">
            Review (<DocInlineCode>review</DocInlineCode>):
          </strong>{' '}
          Pauses automatic execution across any stage and hands off to <DocInlineCode>queueHumanReview</DocInlineCode>.
        </li>
        <li>
          <strong className="font-semibold text-zinc-900">
            Blocked or failed (<DocInlineCode>block</DocInlineCode>, HTTP error, missing fields):
          </strong>{' '}
          Aborts execution immediately so unverified or sensitive data never proceeds.
        </li>
      </ul>

      <div className="pt-1 flex flex-wrap gap-4 text-[13px] font-medium">
        <button
          type="button"
          onClick={() => onNavigate('/docs', undefined, 'security-policies')}
          className="text-[#005D42] hover:underline cursor-pointer"
        >
          Security Policies →
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/docs', undefined, 'api-reference')}
          className="text-[#005D42] hover:underline cursor-pointer"
        >
          API Reference →
        </button>
      </div>
    </div>
  );
}
