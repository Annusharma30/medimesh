'use client';

import React, { useState } from 'react';
import { Bot, Send, X, Database, Sparkles } from 'lucide-react';
import { useMesh } from './MeshContext';
import { answerMeshQuestion, GroundedSourceRow } from '@/lib/explain';
import { Button } from './ui/primitives';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  usedGemini?: boolean;
  sources?: GroundedSourceRow[];
}

const SUGGESTED_QUESTIONS = [
  'Which medicines will run out this week in Patna district?',
  'What should I move from B to A?',
  'Which batches are at expiry risk right now?',
  'What purchase orders should CMS Patna place?',
  'Show cold-chain alerts (Insulin & Oxytocin)',
];

export function AskMediMesh() {
  const { askOpen, setAskOpen, dataset, mesh } = useMesh();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Ask me about critical stockouts, expiry wastage, B→A transfers, cold-chain alerts, or CMS procurement. Every answer is strictly grounded in the live computed supply mesh.',
      usedGemini: false,
      sources: [
        { label: 'Active Nodes', metric: `${dataset.facilities.length} facilities` },
        { label: 'Mesh Health', metric: `${mesh.health.score}/100` },
      ],
    },
  ]);

  if (!askOpen) return null;

  const submitQuestion = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    const grounded = answerMeshQuestion({
      question: trimmed,
      facilities: dataset.facilities,
      medicines: dataset.medicines,
      forecasts: mesh.forecasts,
      expiryItems: mesh.expiryItems,
      proposals: mesh.proposals,
      procurement: mesh.procurement,
      health: mesh.health,
    });

    try {
      const resp = await fetch('/api/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          fallbackAnswer: grounded.answer,
          sources: grounded.sources,
        }),
      });
      const data = await resp.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.answer || grounded.answer,
          usedGemini: Boolean(data.usedGemini),
          sources: grounded.sources,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: grounded.answer,
          usedGemini: false,
          sources: grounded.sources,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-card border-l border-border shadow-2xl flex flex-col">
      <div className="p-4 border-b border-border flex items-center justify-between bg-muted/40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-300 flex items-center justify-center">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display font-semibold text-sm">
              Ask MediMesh Assistant
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Grounded offline engine + optional Gemini API
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Close Ask MediMesh"
          onClick={() => setAskOpen(false)}
          className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Suggested prompts */}
      <div className="px-4 py-2.5 border-b border-border flex gap-1.5 overflow-x-auto">
        {SUGGESTED_QUESTIONS.map((sq) => (
          <button
            key={sq}
            type="button"
            onClick={() => submitQuestion(sq)}
            className="shrink-0 text-[11px] px-2.5 py-1 rounded-full border border-border bg-muted/60 hover:bg-accent text-foreground transition-colors"
          >
            {sq}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m) => (
          <div
            key={m.id}
            className={
              m.role === 'user' ? 'flex justify-end' : 'flex justify-start'
            }
          >
            <div
              className={
                m.role === 'user'
                  ? 'max-w-[85%] rounded-2xl rounded-br-sm px-3.5 py-2.5 bg-teal-600 text-white text-sm'
                  : 'max-w-[92%] rounded-2xl rounded-bl-sm px-3.5 py-3 bg-muted/70 border border-border text-sm space-y-2.5'
              }
            >
              <div className="whitespace-pre-line leading-relaxed">
                {m.text.replace(/\*\*/g, '')}
              </div>
              {m.role === 'assistant' && m.sources && m.sources.length > 0 && (
                <div className="pt-2 border-t border-border/70 space-y-1">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Database className="w-3 h-3" />
                      Source Rows Used
                    </span>
                    <span className="flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-teal-500" />
                      {m.usedGemini ? 'Gemini + Grounded' : 'Offline Grounded'}
                    </span>
                  </div>
                  {m.sources.map((src, i) => (
                    <div
                      key={i}
                      className="text-[11px] font-mono bg-card/80 px-2 py-1 rounded border border-border/60 flex items-center justify-between gap-2"
                    >
                      <span className="truncate font-semibold">{src.label}</span>
                      <span className="text-muted-foreground shrink-0">
                        {src.metric}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="text-xs text-muted-foreground animate-pulse">
            Analyzing live supply mesh...
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuestion(input);
        }}
        className="p-3 border-t border-border flex items-center gap-2 bg-card"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about stockouts, transfers, or expiry..."
          className="flex-1 h-9 px-3 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <Button type="submit" size="sm" disabled={loading || !input.trim()}>
          <Send className="w-3.5 h-3.5" />
        </Button>
      </form>
    </div>
  );
}
