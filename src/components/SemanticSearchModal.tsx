import React, { useState } from 'react';
import { 
  Search, 
  Sparkles, 
  Loader2, 
  ArrowRight, 
  Smile, 
  Calendar, 
  HelpCircle,
  BrainCircuit
} from 'lucide-react';
import type { JournalEntry } from '../types';
import { cosineSimilarity, getSentimentBadgeColor } from '../utils/cosineSimilarity';

interface SemanticSearchModalProps {
  journals: JournalEntry[];
  onSelectEntry: (entry: JournalEntry) => void;
  onNewEntry: () => void;
}

const EXAMPLE_CONCEPTUAL_QUERIES = [
  'Moments when I felt imposter syndrome and pushed through',
  'Deep insights about relationships and boundary setting',
  'Times I found unexpected peace or gratitude in chaotic situations',
  'Career aspirations and long-term creative vision',
];

export const SemanticSearchModal: React.FC<SemanticSearchModalProps> = ({
  journals,
  onSelectEntry,
  onNewEntry,
}) => {
  const [queryText, setQueryText] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<
    Array<{ entry: JournalEntry; similarity: number; excerpt: string }>
  >([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const handlePerformSemanticSearch = async (textToSearch?: string) => {
    const query = (textToSearch || queryText).trim();
    if (!query || isSearching) return;

    if (textToSearch) {
      setQueryText(textToSearch);
    }

    setIsSearching(true);
    setSearchError(null);
    setHasSearched(true);

    try {
      // 1. Generate query embedding from backend
      const response = await fetch('/api/embeddings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: query }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate embedding for search query');
      }

      const { embedding: queryEmbedding } = await response.json();

      if (!queryEmbedding || queryEmbedding.length === 0) {
        throw new Error('No valid embedding returned from engine');
      }

      // 2. Rank journals by cosine similarity
      const ranked = journals.map((entry) => {
        let sim = 0;
        if (entry.embedding && entry.embedding.length > 0) {
          sim = cosineSimilarity(queryEmbedding, entry.embedding);
        } else {
          // If no embedding stored yet, do simple text overlap scoring
          const wordsA = query.toLowerCase().split(/\s+/).filter(Boolean);
          const fullContent = `${entry.title} ${entry.content} ${entry.tags.join(' ')}`.toLowerCase();
          const matches = wordsA.filter((w) => fullContent.includes(w)).length;
          sim = wordsA.length > 0 ? (matches / wordsA.length) * 0.7 : 0.2;
        }

        return {
          entry,
          similarity: Math.max(0, Math.min(1, sim)),
          excerpt: entry.content ? entry.content.slice(0, 180) + '...' : 'Reflection in progress...',
        };
      });

      // Filter and sort
      ranked.sort((a, b) => b.similarity - a.similarity);
      setSearchResults(ranked);
    } catch (err: any) {
      console.error('Semantic search error:', err);
      setSearchError(err?.message || 'Failed to complete semantic search. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-5xl mx-auto w-full space-y-6">
      
      {/* Header */}
      <div>
        <div className="flex items-center space-x-2 text-indigo-600 mb-1">
          <BrainCircuit className="h-4 w-4" />
          <span className="text-[10px] font-bold uppercase tracking-widest">
            Gemini Vector Embeddings
          </span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Conceptual Semantic Search
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Search your personal journal database by conceptual meaning, emotional tone, and psychological themes.
        </p>
      </div>

      {/* Search Input Box */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="semantic-search-input"
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handlePerformSemanticSearch();
              }}
              placeholder="e.g., Moments when I felt imposter syndrome and pushed through..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <button
            id="semantic-search-submit-btn"
            onClick={() => handlePerformSemanticSearch()}
            disabled={!queryText.trim() || isSearching}
            className="flex items-center justify-center space-x-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-500 active:scale-95 disabled:opacity-40 transition-all shrink-0"
          >
            {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>{isSearching ? 'Embedding...' : 'Vector Search'}</span>
          </button>
        </div>

        {/* Suggested Queries */}
        <div>
          <div className="text-[11px] font-semibold text-slate-400 mb-1.5 flex items-center space-x-1">
            <HelpCircle className="h-3 w-3" />
            <span>Try conceptual inquiries:</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {EXAMPLE_CONCEPTUAL_QUERIES.map((example, i) => (
              <button
                key={i}
                onClick={() => handlePerformSemanticSearch(example)}
                className="rounded bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200 hover:text-slate-900 text-left transition-colors"
              >
                "{example}"
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Error Message */}
      {searchError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          {searchError}
        </div>
      )}

      {/* Search Results List */}
      {hasSearched && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>
              Found {searchResults.length} ranked {searchResults.length === 1 ? 'reflection' : 'reflections'}
            </span>
            <span className="text-[11px] text-slate-400">Ranked by Cosine Resonance</span>
          </div>

          {searchResults.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
              <p className="text-xs text-slate-500">
                No matching conceptual thoughts discovered. Try a broader search inquiry.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {searchResults.map(({ entry, similarity, excerpt }) => {
                const matchPct = Math.round(similarity * 100);
                const badgeStyle = getSentimentBadgeColor(entry.sentiment);
                return (
                  <div
                    key={entry.id}
                    onClick={() => onSelectEntry(entry)}
                    className="group rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-slate-300 hover:shadow-md transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center space-x-2.5">
                        <span className={`inline-flex items-center space-x-1 rounded px-2 py-0.5 text-[11px] font-bold border ${badgeStyle.bg} ${badgeStyle.border}`}>
                          <Smile className="h-3 w-3" />
                          <span>{entry.sentiment}</span>
                        </span>

                        <div className="flex items-center space-x-1 text-xs text-slate-400">
                          <Calendar className="h-3 w-3" />
                          <span>{new Date(entry.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>

                      <h4 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                        {entry.title}
                      </h4>

                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {excerpt}
                      </p>

                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {entry.tags.map((tag, i) => (
                          <span
                            key={i}
                            className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Similarity Score Pill */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 sm:border-l border-slate-100 pt-3 sm:pt-0 sm:pl-5 shrink-0">
                      <div className="flex flex-col sm:items-end">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Similarity</span>
                        <div className="flex items-baseline space-x-1">
                          <span className={`text-lg font-bold ${matchPct > 65 ? 'text-indigo-600' : 'text-slate-700'}`}>
                            {matchPct}%
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-1 text-xs font-semibold text-slate-900 sm:mt-2 group-hover:translate-x-1 transition-transform">
                        <span>Open</span>
                        <ArrowRight className="h-3.5 w-3.5 text-indigo-600" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

    </div>
  );
};
