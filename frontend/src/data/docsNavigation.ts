import { DocNavGroup, DocNavItem } from '../types/docs';
import { DocSlug } from '../types/security';

export const DOC_GROUPS: DocNavGroup[] = [
  {
    group: 'GETTING STARTED',
    items: [
      {
        slug: 'quickstart',
        title: 'Quickstart',
        shortDescription:
          'Start with the public Playground or connect an authenticated workflow, and run your first Input Scanner check.',
        headings: [
          { id: 'starting-paths', label: 'Two ways to get started' },
          { id: 'first-scan', label: 'Run a sample scan' },
          { id: 'example-response', label: 'Expected response' },
          { id: 'decisions', label: 'Next steps' },
        ],
      },
    ],
  },
  {
    group: 'SECURITY ENGINES',
    items: [
      {
        slug: 'input-scanner',
        title: 'Input Scanner',
        shortDescription:
          'Screen incoming text using deterministic patterns, Gemini context, and agent security rules.',
        headings: [
          { id: 'what-it-does', label: 'What it does' },
          { id: 'capabilities', label: 'Supported capabilities' },
          { id: 'example-request', label: 'Request example' },
          { id: 'response-handling', label: 'Response handling' },
        ],
      },
      {
        slug: 'action-authorization',
        title: 'Action Authorization',
        shortDescription:
          'Evaluate proposed tool actions and arguments against configured permissions before execution.',
        headings: [
          { id: 'what-it-does', label: 'What it does' },
          { id: 'capabilities', label: 'Supported capabilities' },
          { id: 'example-request', label: 'Request example' },
          { id: 'response-handling', label: 'Response handling' },
        ],
      },
      {
        slug: 'output-inspector',
        title: 'Output Inspector',
        shortDescription:
          'Check generated responses to allow, redact, review, or block sensitive text before delivery.',
        headings: [
          { id: 'what-it-does', label: 'What it does' },
          { id: 'capabilities', label: 'Supported capabilities' },
          { id: 'example-request', label: 'Request example' },
          { id: 'response-handling', label: 'Response handling' },
        ],
      },
    ],
  },
  {
    group: 'INTEGRATION',
    items: [
      {
        slug: 'api-access',
        title: 'API Access',
        shortDescription:
          'Create an agent, generate an API key, and authenticate /v1/* requests.',
        headings: [
          { id: 'setup-steps', label: 'Getting an API key' },
          { id: 'base-url-and-agent-id', label: 'Base URL & agent identifier' },
          { id: 'auth-header', label: 'Authorization header' },
          { id: 'credential-security', label: 'Credential security' },
        ],
      },
      {
        slug: 'connecting-a-workflow',
        title: 'Connecting a Workflow',
        shortDescription:
          'Integrate FlowerRoot HTTP checkpoints into automation platforms and application code.',
        headings: [
          { id: 'workflow-sequence', label: 'Core workflow sequence' },
          { id: 'http-integration', label: 'HTTP setup (n8n, Make)' },
          { id: 'code-examples', label: 'Executable snippets' },
          { id: 'enforcement', label: 'Decision vs. enforcement' },
        ],
      },
      {
        slug: 'complete-example',
        title: 'Complete Example',
        shortDescription:
          'End-to-end support assistant pseudocode showing fail-closed handling across all outcomes.',
        headings: [
          { id: 'scenario-overview', label: 'Support assistant scenario' },
          { id: 'end-to-end-pseudocode', label: 'End-to-end pseudocode' },
          { id: 'outcome-handling', label: 'How outcomes are handled' },
        ],
      },
    ],
  },
  {
    group: 'CONFIGURATION',
    items: [
      {
        slug: 'request-parameters',
        title: 'Request Parameters',
        shortDescription:
          'Adapting agent_id, task, source, content, tool arguments, and destination per endpoint.',
        headings: [
          { id: 'parameter-summary', label: 'Supported request fields' },
          { id: 'adapting-workflows', label: 'Adapting inputs by workflow' },
        ],
      },
      {
        slug: 'gemini-analysis',
        title: 'Gemini Analysis',
        shortDescription:
          'What Gemini contextual analysis adds across public demo scans and authenticated workflows.',
        headings: [
          { id: 'what-gemini-adds', label: 'What Gemini contributes' },
          { id: 'integration-difference', label: 'Public demo vs. workflows' },
          { id: 'scope-and-limitations', label: 'Scope and reliability notes' },
        ],
      },
      {
        slug: 'security-policies',
        title: 'Security Policies',
        shortDescription:
          'Customize how individual agents respond to suspicious requests and restricted information.',
        headings: [
          { id: 'agent-purpose', label: 'Agent Purpose' },
          { id: 'builtin-threat-response', label: 'Built-in Threat Response' },
          { id: 'custom-input-rules', label: 'Custom Input Rules' },
          { id: 'output-protection', label: 'Output Protection' },
          { id: 'testing-policies', label: 'Testing Policies' },
        ],
      },
    ],
  },
  {
    group: 'REFERENCE',
    items: [
      {
        slug: 'api-reference',
        title: 'API Reference',
        shortDescription:
          'Public and authenticated endpoints, request schemas, response fields, and error codes.',
        headings: [
          { id: 'openapi-spec', label: 'Base URL & OpenAPI spec' },
          { id: 'public-endpoints', label: 'Public endpoints' },
          { id: 'authenticated-endpoints', label: 'Authenticated endpoints' },
          { id: 'http-errors', label: 'Common HTTP responses' },
        ],
      },
    ],
  },
];

export const ALL_DOC_ITEMS: DocNavItem[] = DOC_GROUPS.flatMap((g) => g.items);

export function isValidDocSlug(value: string): value is DocSlug {
  return ALL_DOC_ITEMS.some((item) => item.slug === value);
}

export function getDocItem(slug: DocSlug): DocNavItem {
  return ALL_DOC_ITEMS.find((item) => item.slug === slug) ?? ALL_DOC_ITEMS[0];
}

export function getDocGroupTitle(slug: DocSlug): string {
  const group = DOC_GROUPS.find((g) => g.items.some((item) => item.slug === slug));
  return group?.group ?? 'GETTING STARTED';
}

export function getAdjacentDocs(slug: DocSlug): {
  prev: DocNavItem | null;
  next: DocNavItem | null;
} {
  const index = ALL_DOC_ITEMS.findIndex((item) => item.slug === slug);
  if (index === -1) {
    return { prev: null, next: ALL_DOC_ITEMS[1] ?? null };
  }
  return {
    prev: index > 0 ? ALL_DOC_ITEMS[index - 1] : null,
    next: index < ALL_DOC_ITEMS.length - 1 ? ALL_DOC_ITEMS[index + 1] : null,
  };
}
