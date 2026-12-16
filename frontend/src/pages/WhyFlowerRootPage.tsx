import { usePageReveals } from './usePageReveals';
import React, { useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface QaItem {
  id: string;
  question: string;
  paragraphs: string[];
}

interface QaCategory {
  id: string;
  title: string;
  items: QaItem[];
}

const QA_CATEGORIES: QaCategory[] = [
  {
    id: 'purpose-differentiation',
    title: 'Purpose & Differentiation',
    items: [
      {
        id: 'q1',
        question:
          'Why do AI agents need additional security when modern language models already have built-in safeguards?',
        paragraphs: [
          'Modern language models include safeguards, but the risks change when those models gain access to external content, private information and operational tools.',
          'An AI agent processing emails, retrieving documents or interacting with business systems can encounter malicious instructions embedded within otherwise ordinary content.',
          'FlowerRoot introduces an independent layer of security around these interactions, giving applications additional control over what reaches the model, what actions are permitted and what information leaves the workflow.',
        ],
      },
      {
        id: 'q2',
        question: "Can't developers simply write stronger system prompts?",
        paragraphs: [
          'A carefully written system prompt is an important first line of defence. However, the same model responsible for following those instructions also interprets potentially untrusted content.',
          "FlowerRoot allows developers to enforce additional restrictions outside the primary model's reasoning process. Even if the model misinterprets an instruction, independent security checks can still intervene before a supported action is executed or a response is delivered.",
        ],
      },
      {
        id: 'q3',
        question: 'Why not use a second language model to monitor the first?',
        paragraphs: [
          'A second language model can be valuable for identifying suspicious behaviour. FlowerRoot incorporates this approach through Gemini-powered contextual analysis.',
          'Operating a security layer also involves consistent decision handling, deterministic checks, configurable policies, output protection and visibility into security events.',
          'FlowerRoot brings these capabilities together through a reusable service, reducing the security infrastructure developers would otherwise need to build and maintain across individual workflows.',
        ],
      },
      {
        id: 'q4',
        question: "What does FlowerRoot provide beyond Gemini's capabilities?",
        paragraphs: [
          'Gemini contributes contextual understanding, helping FlowerRoot interpret suspicious instructions and evaluate requests against custom semantic rules.',
          'FlowerRoot provides the surrounding security architecture. It manages agent-specific policies, applies deterministic restrictions, validates contextual findings, evaluates supported tool permissions, inspects outgoing content and records security decisions.',
          'Developers can use these capabilities even when their primary application operates with a different language model.',
        ],
      },
      {
        id: 'q5',
        question:
          'Why use FlowerRoot instead of building these security checks independently?',
        paragraphs: [
          'Developers can implement their own security checks. The challenge grows when multiple agents operate across different workflows, each requiring separate restrictions, monitoring and ongoing maintenance.',
          'FlowerRoot provides a centralized way to manage these controls through a consistent API.',
          "A developer can update an agent's security requirements from the workspace, and connected workflows can adopt those changes on subsequent requests without requiring changes to their existing integration.",
        ],
      },
    ],
  },
  {
    id: 'security-reliability',
    title: 'Security & Reliability',
    items: [
      {
        id: 'q6',
        question: "If FlowerRoot uses Gemini, couldn't Gemini itself be manipulated?",
        paragraphs: [
          'Yes. Any language model interpreting untrusted content can potentially make mistakes.',
          'FlowerRoot accounts for this by combining contextual analysis with deterministic detection, validating model responses and maintaining independently enforced restrictions.',
          'Gemini cannot reverse an existing deterministic block. When required contextual analysis cannot be completed, FlowerRoot recommends review unless the request is already blocked.',
          'This reduces dependence on the judgement of a single language model.',
        ],
      },
      {
        id: 'q7',
        question:
          'Why combine deterministic detection with AI-powered contextual analysis?',
        paragraphs: [
          'Deterministic checks provide predictable behaviour for recognized patterns, explicit restrictions and known sensitive information.',
          'However, the same harmful intention can be expressed through many different combinations of words.',
          'Contextual analysis helps identify meaning beyond exact phrasing. Combining both approaches allows FlowerRoot to apply consistent restrictions where possible while using contextual reasoning for less obvious requests.',
        ],
      },
      {
        id: 'q8',
        question:
          'What happens if a malicious instruction escapes the Input Scanner?',
        paragraphs: [
          'An undetected instruction does not necessarily have to result in a harmful outcome.',
          'When the corresponding security engines are integrated, FlowerRoot provides additional checkpoints after the initial scan. Action Authorization can evaluate supported tool proposals against configured permissions, while Output Inspector can identify restricted information before delivery.',
          'For example, an agent influenced into producing a response containing a credential may still have that response blocked during output inspection.',
        ],
      },
      {
        id: 'q9',
        question:
          'Can FlowerRoot guarantee complete protection against prompt injection?',
        paragraphs: [
          'No. Prompt injection is an evolving security challenge, and unfamiliar or carefully disguised instructions can escape detection.',
          'FlowerRoot is designed to reduce the likelihood and potential consequences of these attacks through multiple independent checks.',
          'Its effectiveness depends on the configured policies, the security engines integrated into the workflow and how consistently the application enforces their decisions.',
        ],
      },
      {
        id: 'q10',
        question:
          'How does FlowerRoot handle legitimate requests that appear suspicious?',
        paragraphs: [
          'Some requests can be sensitive without being malicious. A customer requesting the forwarding of business documents, for example, may have a legitimate reason.',
          'FlowerRoot supports a Review recommendation for situations that require additional verification. Developers can route these requests to a human reviewer or another approval process within their application.',
          'Businesses with stricter requirements can configure supported threat categories to trigger an immediate Block recommendation instead.',
        ],
      },
    ],
  },
  {
    id: 'integration-adoption',
    title: 'Integration & Adoption',
    items: [
      {
        id: 'q11',
        question:
          'Why would an application with existing authentication and access controls still need FlowerRoot?',
        paragraphs: [
          'Authentication establishes identity, while access controls determine which resources an application or agent is permitted to access.',
          'A prompt injection can influence how an agent uses permissions it already possesses.',
          'For example, an assistant authorized to retrieve internal documents could encounter embedded instructions that attempt to manipulate its response.',
          'FlowerRoot complements existing access controls by inspecting incoming instructions, supported action proposals and generated responses throughout the workflow.',
        ],
      },
      {
        id: 'q12',
        question:
          'Is FlowerRoot limited to email automation or specific AI models?',
        paragraphs: [
          'No. FlowerRoot communicates through HTTP APIs and can be integrated into applications using different language models, automation platforms and development frameworks.',
          'The Input Scanner supports text originating from users, emails, documents, websites and tool outputs. Output inspection can also be applied to generated responses.',
          'Email automation serves as a practical demonstration. The current Action Authorization engine specifically supports email draft permissions, while broader tool authorization remains an area for future development.',
        ],
      },
      {
        id: 'q13',
        question: 'Can different agents have different security requirements?',
        paragraphs: [
          'Yes. Each registered agent can have its own purpose, custom input rules, threat response preferences and protected output markers.',
          'A customer support assistant might require verification before discussing financial commitments, while an internal research assistant might restrict requests for unpublished information.',
          'These policies can be modified, enabled or disabled independently. Saved changes apply to subsequent requests without regenerating API keys or rebuilding the connected workflow.',
        ],
      },
      {
        id: 'q14',
        question:
          'Does integrating FlowerRoot introduce additional latency or operational costs?',
        paragraphs: [
          'Yes. Additional security checks introduce processing time, and contextual analysis can involve external inference costs.',
          'FlowerRoot allows developers to integrate individual security engines where they are relevant. Deterministic checks can evaluate recognized patterns and explicit restrictions without requiring language model inference for those checks.',
          'The overall impact depends on the workflow architecture, request volume, configured policies and contextual analysis requirements.',
        ],
      },
      {
        id: 'q15',
        question: 'What information does FlowerRoot process and retain?',
        paragraphs: [
          'FlowerRoot processes the content submitted to its security engines, including incoming text, proposed tool arguments and generated responses.',
          'Authenticated workspaces retain agent configurations, security policies and decision metadata such as timestamps, outcomes, matched rules and reason codes. The decision history is designed to record security events without storing the complete submitted message body in those event records.',
          'When Gemini contextual analysis is used, relevant input content, task information and configured contextual rules may be processed by Gemini.',
          'Public demonstration activity is maintained separately within the browser session.',
        ],
      },
    ],
  },
];

const ALL_QUESTION_IDS = QA_CATEGORIES.flatMap((category) =>
  category.items.map((item) => item.id)
);

export const WhyFlowerRootPage: React.FC = () => {
  const [openId, setOpenId] = useState<string>('q1');
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const toggleQuestion = (id: string) => {
    setOpenId((current) => (current === id ? '' : id));
  };

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    id: string
  ) => {
    const currentIndex = ALL_QUESTION_IDS.indexOf(id);
    if (currentIndex === -1) return;

    let targetIndex: number | null = null;
    if (event.key === 'ArrowDown') {
      targetIndex = (currentIndex + 1) % ALL_QUESTION_IDS.length;
    } else if (event.key === 'ArrowUp') {
      targetIndex =
        (currentIndex - 1 + ALL_QUESTION_IDS.length) % ALL_QUESTION_IDS.length;
    } else if (event.key === 'Home') {
      targetIndex = 0;
    } else if (event.key === 'End') {
      targetIndex = ALL_QUESTION_IDS.length - 1;
    }

    if (targetIndex !== null) {
      event.preventDefault();
      const targetId = ALL_QUESTION_IDS[targetIndex];
      triggerRefs.current[targetId]?.focus();
    }
  };

  const root = usePageReveals();
  return (
    <div ref={root} className="fr-motion">
      <section className="pt-14 pb-12 border-b border-zinc-200 px-4 sm:px-6">
        <div data-reveal className="max-w-3xl mx-auto flex flex-col gap-4">
          <h1 className="text-[32px] md:text-[46px] leading-[1.14] tracking-[-0.03em] font-semibold text-zinc-900 text-balance">
            Why FlowerRoot?
          </h1>
          <p className="text-[17px] md:text-[18px] leading-[28px] text-zinc-600 text-pretty max-w-2xl">
            Explore the reasoning behind FlowerRoot, the security challenges it addresses and the decisions that shape its approach.
          </p>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 md:py-16 flex flex-col gap-12 md:gap-14">
        {QA_CATEGORIES.map((category) => (
          <section data-reveal
            key={category.id}
            aria-labelledby={`heading-${category.id}`}
            className="flex flex-col gap-4"
          >
            <h2
              id={`heading-${category.id}`}
              className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#005D42]"
            >
              {category.title}
            </h2>

            <div className="border-y border-zinc-200 divide-y divide-zinc-200">
              {category.items.map((item) => {
                const isOpen = openId === item.id;
                const triggerId = `qa-trigger-${item.id}`;
                const panelId = `qa-panel-${item.id}`;

                return (
                  <div key={item.id}>
                    <h3>
                      <button
                        ref={(el) => {
                          triggerRefs.current[item.id] = el;
                        }}
                        id={triggerId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => toggleQuestion(item.id)}
                        onKeyDown={(e) => handleKeyDown(e, item.id)}
                        className="w-full py-5 text-left flex items-start justify-between gap-4 group focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#005D42] rounded-sm cursor-pointer"
                      >
                        <span
                          className={`text-[15.5px] sm:text-[16px] leading-[24px] font-medium transition-colors duration-150 ${
                            isOpen
                              ? 'text-zinc-900'
                              : 'text-zinc-800 group-hover:text-zinc-900'
                          }`}
                        >
                          {item.question}
                        </span>
                        <ChevronDown
                          aria-hidden="true"
                          className={`w-4 h-4 shrink-0 mt-1 transition-transform duration-200 ${
                            isOpen
                              ? 'rotate-180 text-[#005D42]'
                              : 'text-zinc-400 group-hover:text-zinc-600'
                          }`}
                        />
                      </button>
                    </h3>

                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      aria-hidden={!isOpen}
                      className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                        isOpen
                          ? 'grid-rows-[1fr] opacity-100'
                          : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="pb-6 pr-6 flex flex-col gap-3 text-[15px] leading-[25px] text-zinc-600 text-pretty">
                          {item.paragraphs.map((paragraph, idx) => (
                            <p key={idx}>{paragraph}</p>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};
