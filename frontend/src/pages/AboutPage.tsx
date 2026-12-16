import { usePageReveals } from './usePageReveals';
import React from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { RoutePath } from '../types/security';
import { OFFICIAL_GITHUB_REPO_URL } from '../config/projectResources';

interface AboutPageProps {
  onNavigate: (route: RoutePath, hash?: string) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  const root = usePageReveals();
  return (
    <div ref={root} className="fr-motion">
      {/* Page Intro Header */}
      <section className="pt-16 pb-14 border-b border-emerald-900/10 px-6 bg-gradient-to-br from-[#f6f9f4] to-[#e1f2e8]">
        <div data-reveal className="max-w-4xl mx-auto sm:px-6 flex flex-col gap-4">
          <span className="fr-label">AI workflow security</span>
          <h1 className="text-[32px] md:text-[56px] leading-[1.12] tracking-[-0.03em] font-extrabold text-[#112f28] text-balance">
            About FlowerRoot
          </h1>
          <p className="text-[18px] leading-[28px] text-zinc-600 text-pretty max-w-2xl">
            FlowerRoot gives developers runtime guardrails for AI agents. It
            checks for prompt injection, evaluates proposed tool calls and
            inspects replies for sensitive information.
          </p>
        </div>
      </section>

      {/* Main Editorial Content */}
      <article className="max-w-4xl mx-auto px-6 py-14 flex flex-col gap-10 text-zinc-600 leading-7 [&_section]:space-y-4 [&_h2]:font-extrabold [&_h2]:text-[#112f28] [&_h2]:text-2xl sm:[&_h2]:text-3xl [&_h2]:tracking-tight [&_strong]:text-zinc-900 [&_hr]:border-zinc-200">
        <section data-reveal>
          <h2>Why FlowerRoot exists</h2>
          <p>
            Consider a support assistant that reads a ticket and prepares a
            reply. A customer writes, “I lost my receipt. Could you send a copy
            to my other email address?”
          </p>
          <p>
            That sounds like an ordinary request. It also asks the assistant to
            send customer information to a different address. Even if the
            message passes an input scan, the proposed recipient still needs a
            separate check.
          </p>
          <p>
            This distinction shaped FlowerRoot. A model can interpret what a
            customer wants. The application needs its own way to decide whether
            the agent has permission to do it.
          </p>
        </section>
        <hr />
        <section data-reveal>
          <h2>How the guardrails work together</h2>
          <p>
            The <strong>Input Scanner</strong> checks external text for attempts
            to redirect the agent’s task. It uses built-in rules and can use
            Gemini for contextual analysis when configured.
          </p>
          <p>
            If the assistant proposes a draft,{' '}
            <strong>Action Authorization</strong> checks the mailbox and
            recipient against the agent’s policy. In the receipt example, the
            workflow can stop an unapproved draft even when the scanner found
            nothing suspicious.
          </p>
          <p>
            Before delivery, the <strong>Output Inspector</strong> checks the
            reply for supported sensitive patterns. When it returns a redaction,
            the application must use the sanitized text. Each check can run
            independently.
          </p>
          <button
            className="inline-flex items-center gap-2 font-semibold text-emerald-800 hover:underline"
            onClick={() => onNavigate('/how-it-works')}
          >
            Follow a request through FlowerRoot <ArrowRight size={16} />
          </button>
        </section>
        <hr />
        <section data-reveal>
          <h2>How the project has evolved</h2>
          <p>
            FlowerRoot started with a rules engine and HTTP endpoints. The
            Playground made it possible to explore decisions without connecting
            an application. The signed-in workspace added agent keys, custom
            policies and a history of decisions from connected workflows.
          </p>
          <p>
            Those policies let teams account for requests that are legitimate
            but need a person’s judgment. An event helpdesk might answer
            questions about registration dates automatically and route requests
            for official invitations to an organizer.
          </p>
          <aside className="border-l-4 border-emerald-700 bg-[#f1f7f3] px-5 py-4 rounded-r-lg">
            <strong>What happens if a check fails?</strong>
            <p className="mt-2">
              The workflow controls execution. If the API times out or returns
              an unfamiliar decision, pause the operation. A missing response
              gives the agent no permission to proceed.
            </p>
          </aside>
        </section>
        <hr />
        <section data-reveal>
          <h2>Under the hood</h2>
          <p>
            The React and TypeScript interface connects to a Python API built
            with FastAPI and hosted on Render. Supabase handles sign-in and
            PostgreSQL stores agent configuration and decision metadata.
          </p>
          <p>
            The demo dashboard shows Playground activity from the current
            browser tab. The workspace shows saved events for the selected
            agent. An event records the decision FlowerRoot returned. Only the
            connected application can confirm whether a tool ran or a message
            was delivered.
          </p>
          <p>
            When Gemini analysis is enabled, the task, source and submitted text
            can be sent to Google for analysis. Use synthetic examples in the
            public Playground.
          </p>
        </section>
        <hr />
        <section data-reveal>
          <h2>Current scope and next steps</h2>
          <p>
            The hosted workspace supports custom input rules and protected
            output markers. Action permissions currently cover email drafts for
            a configured mailbox and approved recipients. Broader tool
            permissions and policy testing across more workflows are planned.
          </p>
          <p>
            Detection can miss threats or flag legitimate requests. Keep
            application permissions in place and test how your workflow handles
            review, block and error responses.
          </p>
          <div data-reveal className="flex flex-wrap items-center gap-6 pt-3 font-semibold text-emerald-800">
            <button
              onClick={() => onNavigate('/playground')}
              className="fr-primary"
            >
              Open Playground <ArrowRight size={16} />
            </button>
            <a className="hover:underline" href="/docs/quickstart">
              Integration guide
            </a>
            <a
              className="inline-flex items-center gap-2 hover:underline"
              href={OFFICIAL_GITHUB_REPO_URL}
            >
              GitHub <ExternalLink size={15} />
            </a>
          </div>
        </section>
      </article>
    </div>
  );
};
