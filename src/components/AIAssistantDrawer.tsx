import React, { useState } from 'react';
import { Bot, Check, Loader2, Send, X } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { StatusLabel } from './ui/ERPPrimitives';

const QUICK_PROMPTS = [
  'Which materials are currently below reorder level or stocked out?',
  'Which suppliers have the highest delivery delays?',
  'What is the total value of blocked inventory?',
  'Which SKUs are overstocked and tying up working capital?',
  'Which shipments are delayed and what is the lowest-cost route?',
  'Which vendor offers the lowest total procurement cost on open RFQs?',
  'What is the forecasted demand trend for next month?',
];

export const AIAssistantDrawer: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const { state, aiDrawerOpen, setAiDrawerOpen, addAIRecommendations, handleAIRecommendation, notify } = useERP();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [history, setHistory] = useState<
    { question: string; answer: string; highlights: string[] }[]
  >([]);

  if (!embedded && !aiDrawerOpen) return null;

  const runAnalysis = async (qText: string) => {
    const clean = qText.trim();
    if (!clean || loading) return;
    setLoading(true);
    setErrorMsg(null);
    setQuestion('');

    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: clean }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to execute AI analysis.');
        notify('error', 'AI Analyst Error', data.error || 'Check Gemini API configuration.');
      } else {
        setHistory((prev) => [
          {
            question: clean,
            answer: data.answer || 'Analysis complete.',
            highlights: Array.isArray(data.highlights) ? data.highlights : [],
          },
          ...prev,
        ]);
        if (Array.isArray(data.recommendations) && data.recommendations.length > 0) {
          addAIRecommendations(
            data.recommendations.map((r: Record<string, unknown>) => ({
              title: String(r.title || 'Supply Chain Optimization'),
              category: (r.category as 'Inventory') || 'Inventory',
              impact: String(r.impact || 'Operational improvement'),
              rationale: String(r.rationale || ''),
              suggestedActionType: (r.suggestedActionType as 'ADVISORY') || 'ADVISORY',
              payload: {
                materialNumber: r.materialNumber ? String(r.materialNumber) : undefined,
                quantity: r.quantity ? Number(r.quantity) : undefined,
                plantCode: r.plantCode ? String(r.plantCode) : undefined,
                shipmentId: r.shipmentId ? String(r.shipmentId) : undefined,
                vendorCode: r.vendorCode ? String(r.vendorCode) : undefined,
              },
            }))
          );
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error calling AI Analyst';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const content = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900">
      <div className="px-4 py-3 border-b border-[#D9E0E6] dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded bg-[#0070F2]/10 text-[#0070F2] dark:text-sky-400 flex items-center justify-center">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#1D2D3E] dark:text-slate-100">
              AI Supply Chain Analyst
            </h3>
            <p className="text-xs text-[#556B82] dark:text-slate-400">
              Grounded in live GIM001 inventory, procurement &amp; logistics data
            </p>
          </div>
        </div>
        {!embedded && (
          <button
            type="button"
            onClick={() => setAiDrawerOpen(false)}
            className="p-1.5 rounded hover:bg-[#F5F6F7] dark:hover:bg-slate-800 text-[#556B82]"
            aria-label="Close AI Analyst"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div>
          <div className="text-xs font-medium text-[#556B82] dark:text-slate-400 mb-2">
            Analytical Prompts
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => runAnalysis(p)}
                disabled={loading}
                className="text-left text-xs px-2.5 py-1.5 rounded border border-[#D9E0E6] dark:border-slate-700 bg-[#F5F6F7] dark:bg-slate-800/60 hover:border-[#0070F2] text-[#1D2D3E] dark:text-slate-200 transition-colors"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
            {errorMsg}
          </div>
        )}

        {loading && (
          <div className="p-4 rounded border border-[#D9E0E6] dark:border-slate-800 bg-[#F5F6F7] dark:bg-slate-950/40 flex items-center gap-2.5 text-sm text-[#556B82]">
            <Loader2 className="w-4 h-4 animate-spin text-[#0070F2]" />
            <span>Analyzing live ERP ledger, stock balances, and shipment metrics...</span>
          </div>
        )}

        {history.map((item, idx) => (
          <div key={idx} className="border border-[#D9E0E6] dark:border-slate-800 rounded-md p-3.5 space-y-2.5">
            <div className="text-xs font-semibold text-[#0070F2] dark:text-sky-400">
              Query: {item.question}
            </div>
            <p className="text-sm text-[#1D2D3E] dark:text-slate-200 leading-relaxed whitespace-pre-line">
              {item.answer}
            </p>
            {item.highlights.length > 0 && (
              <ul className="space-y-1 pt-2 border-t border-[#E5E9EE] dark:border-slate-800 text-xs text-[#556B82] dark:text-slate-300 list-disc pl-4">
                {item.highlights.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            )}
          </div>
        ))}

        {state.aiRecommendations.length > 0 && (
          <div className="space-y-2.5 pt-2">
            <div className="text-xs font-semibold text-[#1D2D3E] dark:text-slate-200">
              Actionable Recommendations ({state.aiRecommendations.length})
            </div>
            {state.aiRecommendations.map((rec) => (
              <div
                key={rec.id}
                className="border border-[#D9E0E6] dark:border-slate-800 rounded-md p-3 bg-[#F5F6F7]/60 dark:bg-slate-950/40 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-[#556B82] dark:text-slate-400">
                      {rec.category} · {rec.suggestedActionType}
                    </div>
                    <div className="text-sm font-semibold text-[#1D2D3E] dark:text-slate-100">
                      {rec.title}
                    </div>
                  </div>
                  <StatusLabel status={rec.status} />
                </div>
                <p className="text-xs text-[#556B82] dark:text-slate-300">{rec.rationale}</p>
                <div className="text-xs font-medium text-[#0070F2] dark:text-sky-400">
                  Projected Impact: {rec.impact}
                </div>
                {rec.status === 'Pending' && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleAIRecommendation(rec.id, 'Accepted')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[#0070F2] text-white rounded hover:bg-[#0058C4]"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Accept &amp; Execute</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAIRecommendation(rec.id, 'Rejected')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-[#D9E0E6] dark:border-slate-700 text-[#556B82] dark:text-slate-300 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runAnalysis(question);
        }}
        className="p-3 border-t border-[#D9E0E6] dark:border-slate-800 flex items-center gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about stockouts, delayed shipments, vendor costs..."
          className="flex-1 px-3 py-2 text-sm bg-[#F5F6F7] dark:bg-slate-950 border border-[#D9E0E6] dark:border-slate-700 rounded focus:outline-none focus:border-[#0070F2]"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="px-3.5 py-2 bg-[#0070F2] text-white text-sm font-medium rounded hover:bg-[#0058C4] disabled:opacity-50 inline-flex items-center gap-1.5"
        >
          <Send className="w-4 h-4" />
          <span>Analyze</span>
        </button>
      </form>
    </div>
  );

  if (embedded) {
    return <div className="border border-[#D9E0E6] dark:border-slate-800 rounded-md overflow-hidden h-[560px]">{content}</div>;
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
      <div className="w-full max-w-lg h-full shadow-2xl border-l border-[#D9E0E6] dark:border-slate-800">
        {content}
      </div>
    </div>
  );
};
