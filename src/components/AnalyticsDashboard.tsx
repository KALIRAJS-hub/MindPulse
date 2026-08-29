import React, { useState, useMemo } from 'react';
import { 
  Sparkles, 
  TrendingUp, 
  Smile, 
  Brain, 
  Tag, 
  Flame, 
  Calendar, 
  Lightbulb, 
  CheckCircle2, 
  Loader2,
  BrainCircuit,
  BarChart3
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import type { JournalEntry, WeeklyGrowthReport } from '../types';

interface AnalyticsDashboardProps {
  journals: JournalEntry[];
  streakDays: number;
}

const SENTIMENT_COLORS: Record<string, string> = {
  Growth: '#10b981', // emerald
  Positive: '#f59e0b', // amber
  Reflective: '#6366f1', // indigo
  Anxious: '#f43f5e', // rose
  Neutral: '#64748b', // slate
};

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  journals,
  streakDays,
}) => {
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [growthReport, setGrowthReport] = useState<WeeklyGrowthReport | null>(null);
  const [synthesisError, setSynthesisError] = useState<string | null>(null);

  // Chronological Mood Timeline data
  const moodTimelineData = useMemo(() => {
    return [...journals]
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .slice(-14)
      .map((entry) => ({
        date: new Date(entry.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' }),
        mood: entry.moodScore || 7,
        title: entry.title,
        sentiment: entry.sentiment,
      }));
  }, [journals]);

  // Sentiment Counts Breakdown
  const sentimentDistribution = useMemo(() => {
    const counts: Record<string, number> = {
      Growth: 0,
      Positive: 0,
      Reflective: 0,
      Anxious: 0,
      Neutral: 0,
    };
    journals.forEach((j) => {
      if (counts[j.sentiment] !== undefined) {
        counts[j.sentiment] += 1;
      } else {
        counts.Neutral += 1;
      }
    });
    return Object.keys(counts).map((key) => ({
      name: key,
      count: counts[key],
      color: SENTIMENT_COLORS[key] || '#64748b',
    }));
  }, [journals]);

  // Tag Frequency ranking
  const topTags = useMemo(() => {
    const tagMap: Record<string, number> = {};
    journals.forEach((j) => {
      (j.tags || []).forEach((t) => {
        tagMap[t] = (tagMap[t] || 0) + 1;
      });
    });
    return Object.entries(tagMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [journals]);

  // Call Gemini Weekly Growth Synthesis API
  const handleGenerateSynthesis = async () => {
    if (journals.length === 0) return;
    setIsSynthesizing(true);
    setSynthesisError(null);

    try {
      const response = await fetch('/api/synthesize-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entries: journals.map((j) => ({
            title: j.title,
            content: j.content,
            sentiment: j.sentiment,
            tags: j.tags,
            createdAt: j.createdAt,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error('Synthesis endpoint returned an error');
      }

      const data = await response.json();
      setGrowthReport({
        ...data,
        generatedAt: new Date().toISOString(),
      });
    } catch (err: any) {
      console.error('Synthesis generation error:', err);
      setSynthesisError(err?.message || 'Failed to synthesize growth insights. Please try again.');
    } finally {
      setIsSynthesizing(false);
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto w-full space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Growth & Emotional Analytics
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Algorithmic mood tracking, sentiment distribution, and AI-synthesized personal breakthroughs.
          </p>
        </div>

        <button
          id="generate-growth-report-btn"
          onClick={handleGenerateSynthesis}
          disabled={isSynthesizing || journals.length === 0}
          className="inline-flex items-center space-x-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 disabled:opacity-50 text-white rounded-xl font-medium text-xs shadow-xs transition-all self-start sm:self-auto shrink-0"
        >
          {isSynthesizing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Synthesizing Insights...</span>
            </>
          ) : (
            <>
              <BrainCircuit className="h-4 w-4" />
              <span>Generate AI Growth Synthesis</span>
            </>
          )}
        </button>
      </div>

      {/* Synthesis Report Card if available */}
      {growthReport && (
        <div className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-indigo-600">
              <Brain className="h-5 w-5" />
              <span className="text-xs font-bold tracking-wider uppercase">
                AI Cognitive Synthesis Report
              </span>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              Generated {new Date(growthReport.generatedAt).toLocaleDateString()}
            </span>
          </div>

          <div>
            <h3 className="text-xl font-bold text-slate-900 tracking-tight">
              "{growthReport.summaryHeadline}"
            </h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              {growthReport.emotionalTrajectory}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            {/* Key Themes */}
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
              <div className="text-xs font-bold text-slate-800 mb-2 flex items-center space-x-1.5">
                <Tag className="h-3.5 w-3.5 text-indigo-600" />
                <span>Detected Core Themes</span>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-600">
                {growthReport.keyThemes.map((theme, i) => (
                  <li key={i} className="flex items-start space-x-1.5">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span>{theme}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Growth Breakthroughs */}
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
              <div className="text-xs font-bold text-slate-800 mb-2 flex items-center space-x-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>Breakthroughs & Wins</span>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-600">
                {growthReport.growthBreakthroughs.map((win, i) => (
                  <li key={i} className="flex items-start space-x-1.5">
                    <span className="text-emerald-600 font-bold">•</span>
                    <span>{win}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Recommended Action */}
            <div className="rounded-xl bg-indigo-900 p-4 text-white">
              <div className="text-xs font-bold text-indigo-200 mb-2 flex items-center space-x-1.5">
                <Lightbulb className="h-3.5 w-3.5 text-amber-300" />
                <span className="uppercase tracking-wide text-[10px]">Weekly Micro-Habit</span>
              </div>
              <p className="text-xs text-indigo-100 leading-relaxed font-medium">
                {growthReport.recommendedAction}
              </p>
            </div>
          </div>

          {/* Suggested future prompts */}
          {growthReport.suggestedReflections && (
            <div className="pt-3 border-t border-slate-100">
              <div className="text-xs font-bold text-slate-700 mb-2">
                Recommended Inquiries for Your Next Reflection:
              </div>
              <div className="flex flex-wrap gap-2">
                {growthReport.suggestedReflections.map((prompt, i) => (
                  <span
                    key={i}
                    className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200"
                  >
                    "{prompt}"
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {synthesisError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          {synthesisError}
        </div>
      )}

      {/* Visual Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Mood Trajectory Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Mood Trajectory (Recent Reflections)
              </h3>
              <p className="text-xs text-slate-500">
                Tracking emotional valence on a 1 to 10 scale
              </p>
            </div>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>

          {moodTimelineData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-400">
              No reflection entries recorded yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={moodTimelineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="moodGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.6} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} />
                  <YAxis domain={[1, 10]} ticks={[2, 4, 6, 8, 10]} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="rounded-lg border border-slate-200 bg-white p-2.5 shadow-md text-xs">
                            <div className="font-bold text-slate-900">{data.title}</div>
                            <div className="text-indigo-600 font-semibold mt-0.5">Mood Score: {data.mood}/10</div>
                            <div className="text-slate-400 text-[10px]">{data.date} • {data.sentiment}</div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="mood"
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#moodGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Sentiment Distribution Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Emotional Sentiment Distribution
              </h3>
              <p className="text-xs text-slate-500">
                Proportion of emotional categories across all entries
              </p>
            </div>
            <Smile className="h-4 w-4 text-indigo-500" />
          </div>

          {journals.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-400">
              No sentiment data available.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sentimentDistribution} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.6} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="rounded-lg border border-slate-200 bg-white p-2 shadow-md text-xs">
                            <span className="font-bold">{data.name}: </span>
                            <span>{data.count} entries</span>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {sentimentDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

      </div>

      {/* Top Reflection Tags */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="font-bold text-slate-900 text-sm mb-1">
          Frequent Reflection Themes & Tags
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Structured themes categorized by Gemini during journaling turns
        </p>

        {topTags.length === 0 ? (
          <div className="text-xs text-slate-400">No themes identified yet.</div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {topTags.map(([tag, count]) => (
              <div
                key={tag}
                className="flex items-center space-x-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                <span>#{tag}</span>
                <span className="rounded bg-slate-200 px-1.5 py-0.2 text-[10px] font-bold text-slate-700">
                  {count}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
