import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Tag, 
  Calendar, 
  Star, 
  Trash2, 
  Mic, 
  Smile, 
  Sparkles,
  ArrowRight,
  TrendingUp,
  FileText,
  Clock
} from 'lucide-react';
import type { JournalEntry, SentimentType } from '../types';
import { getSentimentBadgeColor } from '../utils/cosineSimilarity';

interface JournalListProps {
  journals: JournalEntry[];
  onSelectEntry: (entry: JournalEntry) => void;
  onNewEntry: () => void;
  onDeleteEntry: (id: string) => Promise<void>;
  onToggleFavorite: (id: string, isFav: boolean) => Promise<void>;
}

const SENTIMENT_FILTERS: (SentimentType | 'All')[] = [
  'All',
  'Growth',
  'Positive',
  'Reflective',
  'Anxious',
  'Neutral',
];

export const JournalList: React.FC<JournalListProps> = ({
  journals,
  onSelectEntry,
  onNewEntry,
  onDeleteEntry,
  onToggleFavorite,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSentiment, setSelectedSentiment] = useState<SentimentType | 'All'>('All');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'mood' | 'words'>('newest');

  // Extract all unique tags
  const allTags = useMemo(() => {
    const tagsSet = new Set<string>();
    journals.forEach((j) => (j.tags || []).forEach((t) => tagsSet.add(t)));
    return Array.from(tagsSet);
  }, [journals]);

  // Filter & sort logic
  const filteredJournals = useMemo(() => {
    return journals
      .filter((entry) => {
        // Sentiment filter
        if (selectedSentiment !== 'All' && entry.sentiment !== selectedSentiment) {
          return false;
        }
        // Favorites filter
        if (onlyFavorites && !entry.isFavorite) {
          return false;
        }
        // Tag filter
        if (selectedTag && !entry.tags.includes(selectedTag)) {
          return false;
        }
        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = entry.title.toLowerCase().includes(q);
          const matchContent = entry.content.toLowerCase().includes(q);
          const matchTags = entry.tags.some((t) => t.toLowerCase().includes(q));
          if (!matchTitle && !matchContent && !matchTags) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        if (sortBy === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        if (sortBy === 'mood') return (b.moodScore || 0) - (a.moodScore || 0);
        if (sortBy === 'words') return (b.wordCount || 0) - (a.wordCount || 0);
        return 0;
      });
  }, [journals, selectedSentiment, onlyFavorites, selectedTag, searchQuery, sortBy]);

  // Stats calculation
  const totalWords = useMemo(() => journals.reduce((acc, curr) => acc + (curr.wordCount || 0), 0), [journals]);
  const avgMood = useMemo(() => {
    if (journals.length === 0) return 0;
    const sum = journals.reduce((acc, curr) => acc + (curr.moodScore || 7), 0);
    return (sum / journals.length).toFixed(1);
  }, [journals]);

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto w-full space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Personal Reflections</h1>
          <p className="text-xs text-slate-500 mt-1">
            Review past multi-turn dialogues, sentiment trends, and constructive takeaways.
          </p>
        </div>

        <button
          id="list-new-reflection-btn"
          onClick={onNewEntry}
          className="inline-flex items-center space-x-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white rounded-xl font-medium text-xs shadow-xs transition-all self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New Reflection</span>
        </button>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Reflections</span>
            <FileText className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {journals.length}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Words Written</span>
            <Sparkles className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {totalWords.toLocaleString()}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Average Mood</span>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="flex items-baseline space-x-1">
            <span className="text-2xl font-bold text-emerald-600">
              {avgMood}
            </span>
            <span className="text-xs text-slate-400">/ 10</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Storage Status</span>
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          </div>
          <div className="text-xs font-semibold text-slate-800 mt-1">
            Cloud Firestore Synced
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        
        {/* Top row: search + sort + favorites */}
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="journal-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reflections, insights, or topics..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-4 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
            <button
              id="filter-favorites-btn"
              onClick={() => setOnlyFavorites(!onlyFavorites)}
              className={`flex items-center space-x-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                onlyFavorites
                  ? 'border-amber-400 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-amber-500 text-amber-500' : ''}`} />
              <span>Favorites</span>
            </button>

            <select
              id="journal-sort-select"
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="mood">Highest Mood</option>
              <option value="words">Longest Content</option>
            </select>
          </div>
        </div>

        {/* Sentiment Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Sentiment:</span>
          {SENTIMENT_FILTERS.map((sentiment) => {
            const isSelected = selectedSentiment === sentiment;
            return (
              <button
                key={sentiment}
                onClick={() => setSelectedSentiment(sentiment)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
                  isSelected
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {sentiment}
              </button>
            );
          })}
        </div>

        {/* Tag Cloud Filter */}
        {allTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Tags:</span>
            {selectedTag && (
              <button
                onClick={() => setSelectedTag(null)}
                className="rounded-md bg-slate-300 px-2 py-0.5 text-[11px] font-bold text-slate-800"
              >
                ✕ Clear Tag
              </button>
            )}
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  selectedTag === tag
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

      </div>

      {/* Journal Cards Grid */}
      {filteredJournals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
            <Sparkles className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            {journals.length === 0 ? 'Your reflection canvas is ready.' : 'No matching entries found.'}
          </h3>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
            {journals.length === 0
              ? 'Start a structured dialogue with the Gemini reflection partner or dictate a voice thought.'
              : 'Try clearing your active sentiment filters or search terms.'}
          </p>
          <button
            id="empty-state-new-btn"
            onClick={onNewEntry}
            className="mt-5 inline-flex items-center space-x-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            <span>Create Reflection</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredJournals.map((entry) => {
            const badgeStyle = getSentimentBadgeColor(entry.sentiment);
            return (
              <div
                key={entry.id}
                onClick={() => onSelectEntry(entry)}
                className="group relative flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-slate-300 hover:shadow-md transition-all cursor-pointer"
              >
                <div>
                  {/* Card Header: Sentiment & Quick Actions */}
                  <div className="flex items-center justify-between mb-3">
                    <span className={`inline-flex items-center space-x-1.5 rounded px-2 py-0.5 text-[11px] font-bold border ${badgeStyle.bg} ${badgeStyle.border}`}>
                      <Smile className="h-3 w-3" />
                      <span>{entry.sentiment}</span>
                    </span>

                    <div className="flex items-center space-x-1">
                      {entry.audioBase64 && (
                        <span title="Contains audio note" className="p-1 text-rose-500">
                          <Mic className="h-3.5 w-3.5" />
                        </span>
                      )}

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(entry.id, !entry.isFavorite);
                        }}
                        title={entry.isFavorite ? 'Remove Favorite' : 'Add to Favorites'}
                        className="p-1 text-slate-400 hover:text-amber-500 transition-colors"
                      >
                        <Star className={`h-4 w-4 ${entry.isFavorite ? 'fill-amber-500 text-amber-500' : ''}`} />
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Delete "${entry.title}"?`)) {
                            onDeleteEntry(entry.id);
                          }
                        }}
                        title="Delete reflection"
                        className="p-1 text-slate-400 hover:text-rose-600 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Title */}
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1">
                    {entry.title}
                  </h3>

                  {/* Excerpt */}
                  <p className="mt-2 text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {entry.content || 'Multi-turn reflection in progress...'}
                  </p>

                  {/* Growth Highlights Banner */}
                  {entry.growthHighlights && entry.growthHighlights.length > 0 && (
                    <div className="mt-3 rounded-lg bg-indigo-50 p-2 text-[11px] text-indigo-900 border border-indigo-100 line-clamp-1 italic font-medium">
                      "{entry.growthHighlights[0]}"
                    </div>
                  )}
                </div>

                {/* Card Footer: Tags & Metadata */}
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <div className="flex flex-wrap gap-1 mb-2.5">
                    {entry.tags.slice(0, 3).map((tag, i) => (
                      <span
                        key={i}
                        className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600"
                      >
                        #{tag}
                      </span>
                    ))}
                    {entry.tags.length > 3 && (
                      <span className="text-[10px] text-slate-400 font-medium">+{entry.tags.length - 3}</span>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <div className="flex items-center space-x-1">
                      <Calendar className="h-3 w-3" />
                      <span>{new Date(entry.createdAt).toLocaleDateString()}</span>
                    </div>

                    <div className="flex items-center space-x-1.5 text-slate-500 font-medium">
                      <span>{entry.chatTurns.length} turns</span>
                      <span>•</span>
                      <span>{entry.wordCount || 0} words</span>
                    </div>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
