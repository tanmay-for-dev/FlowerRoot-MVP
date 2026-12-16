import { usePageReveals } from './usePageReveals';
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { DashboardPreview } from '../components/DashboardPreview';
import { ProblemSection } from '../components/ProblemSection';
import { LayersSection } from '../components/LayersSection';
import { PlaygroundSection } from '../components/PlaygroundSection';
import { DocsSection } from '../components/DocsSection';
import type { RoutePath, ScenarioKey } from '../types/security';
import './home.css';

export type PublicProps = { onNavigate: (path: RoutePath) => void };

export function HomePage({ onNavigate }: PublicProps) {
  const root = usePageReveals();
  const [scenario, select] = useState<ScenarioKey>('injection');
  return (
    <div ref={root} className="fr-home fr-motion">
      <div className="fr-intro">
        <section className="fr pt-16 md:pt-22 pb-12 px-6 max-w-6xl mx-auto">
          <p className="fr-label">AI workflow security</p>
          <h1>What happens when someone <span>manipulates</span> your AI agent?</h1>
          <p className="fr-lead">
            FlowerRoot is a configurable security layer for AI agents and
            LLM-powered applications. Detect prompt injection, enforce custom
            security policies, authorize tool calls and inspect sensitive
            outputs across your AI workflows.
          </p>
          <div className="flex flex-wrap items-center gap-6 mt-7">
            <button className="fr-primary" onClick={() => onNavigate('/playground')}>
              Open Playground <ArrowRight size={17} />
            </button>
            <a href="/how-it-works">How it works &rarr;</a>
          </div>
        </section>
        <DashboardPreview onNavigate={onNavigate} />
      </div>
      <ProblemSection />
      <LayersSection onSelectScenario={select} />
      <PlaygroundSection activeScenario={scenario} onSelectScenario={select} onNavigate={onNavigate} />
      <section className="bg-[#ecf6ef] border-t border-emerald-900/10">
        <div className="max-w-6xl mx-auto px-6 py-16 md:py-22 grid md:grid-cols-2 gap-8">
          <div data-reveal>
            <p className="fr-label mb-4">Custom security policies</p>
            <h2>When should a person step in?</h2>
          </div>
          <div data-reveal className="text-lg leading-8 text-zinc-700">
            <p>A helpdesk chatbot can answer questions about event dates. A request for an official invitation may need an organizer.</p>
            <p className="mt-4">Set a phrase or topic rule for that agent. When FlowerRoot returns a review decision, your workflow can pause the reply and flag the request for a person.</p>
            <a className="inline-block mt-5 text-emerald-900 font-bold text-base hover:underline" href="/workspace">Open workspace &rarr;</a>
          </div>
        </div>
      </section>
      <DocsSection onNavigate={onNavigate} />
    </div>
  );
}
