import React from 'react';
import { 
  BookOpen, 
  Sparkles, 
  BarChart3, 
  Search, 
  Plus, 
  Flame, 
  LogOut, 
  ShieldCheck,
  Mic,
  MessageSquare,
  Compass
} from 'lucide-react';
import type { User } from 'firebase/auth';

interface NavbarProps {
  user: User | null;
  activeTab: 'journals' | 'reflection' | 'analytics' | 'search';
  setActiveTab: (tab: 'journals' | 'reflection' | 'analytics' | 'search') => void;
  onNewEntry: () => void;
  onOpenVoiceModal: () => void;
  onSignOut: () => void;
  streakDays: number;
  totalJournals: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  activeTab,
  setActiveTab,
  onNewEntry,
  onOpenVoiceModal,
  onSignOut,
  streakDays,
  totalJournals,
}) => {
  if (!user) return null;

  return (
    <>
      {/* Desktop Professional Polish Dark Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 text-slate-300 p-6 shrink-0 h-screen sticky top-0 justify-between border-r border-slate-800">
        
        <div className="flex flex-col space-y-8">
          {/* Brand Header */}
          <div className="flex items-center justify-between">
            <button 
              id="brand-logo-btn"
              onClick={() => setActiveTab('journals')}
              className="flex items-center gap-3 text-left group"
            >
              <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center text-white font-bold text-base shadow-sm group-hover:scale-105 transition-transform">
                G
              </div>
              <div>
                <span className="text-white font-semibold text-lg tracking-tight block">MindPulse</span>
                <span className="text-[10px] text-slate-400 font-medium tracking-wide">Gemini Journal</span>
              </div>
            </button>
          </div>

          {/* Quick Action CTAs */}
          <div className="space-y-2">
            <button
              id="sidebar-new-reflection-btn"
              onClick={onNewEntry}
              className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] text-white rounded-lg font-medium text-xs shadow-sm transition-all"
            >
              <Plus className="h-4 w-4" />
              <span>New Reflection</span>
            </button>

            <button
              id="sidebar-voice-btn"
              onClick={onOpenVoiceModal}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white rounded-lg font-medium text-xs transition-colors border border-slate-700/60"
            >
              <Mic className="h-3.5 w-3.5 text-rose-400" />
              <span>Record Voice Note</span>
            </button>
          </div>

          {/* Main Navigation Links */}
          <nav className="space-y-1.5 pt-2">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 mb-2">
              Workspace
            </div>

            <button
              id="nav-journals-tab"
              onClick={() => setActiveTab('journals')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'journals'
                  ? 'bg-slate-800 text-white font-semibold shadow-xs'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-4 h-4 rounded border-2 ${activeTab === 'journals' ? 'border-indigo-400 bg-indigo-500/20' : 'border-slate-600'}`} />
                <span>Reflections</span>
              </div>
              <span className="text-[11px] bg-slate-800 px-2 py-0.5 rounded text-slate-400 font-semibold border border-slate-700/50">
                {totalJournals}
              </span>
            </button>

            <button
              id="nav-reflection-tab"
              onClick={() => setActiveTab('reflection')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'reflection'
                  ? 'bg-slate-800 text-white font-semibold shadow-xs'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              <div className={`w-4 h-4 rounded-full border-2 ${activeTab === 'reflection' ? 'border-indigo-400 bg-indigo-500/20' : 'border-slate-600'}`} />
              <span>AI Companion</span>
            </button>

            <button
              id="nav-analytics-tab"
              onClick={() => setActiveTab('analytics')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'analytics'
                  ? 'bg-slate-800 text-white font-semibold shadow-xs'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              <div className={`w-4 h-4 rounded-sm border-2 ${activeTab === 'analytics' ? 'border-indigo-400 bg-indigo-500/20' : 'border-slate-600'}`} />
              <span>Growth Analytics</span>
            </button>

            <button
              id="nav-search-tab"
              onClick={() => setActiveTab('search')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'search'
                  ? 'bg-slate-800 text-white font-semibold shadow-xs'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              <div className={`w-4 h-4 rounded-sm border-2 rotate-45 ${activeTab === 'search' ? 'border-indigo-400 bg-indigo-500/20' : 'border-slate-600'}`} />
              <span>Semantic Search</span>
            </button>
          </nav>
        </div>

        {/* User Profile & Streak Footer */}
        <div className="pt-6 border-t border-slate-800 space-y-4">
          {/* Streak Indicator */}
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-800/50 border border-slate-800">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-amber-400 fill-amber-400/30 animate-pulse" />
              <span className="text-xs font-medium text-slate-300">{streakDays} Day Streak</span>
            </div>
            <span className="text-[10px] bg-amber-400/10 text-amber-300 font-bold px-1.5 py-0.5 rounded border border-amber-400/20">
              ACTIVE
            </span>
          </div>

          {/* User Account */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User'}
                  className="w-8 h-8 rounded-full bg-slate-700 object-cover border border-slate-700 shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs text-white font-semibold shrink-0">
                  {(user.displayName?.[0] || user.email?.[0] || 'U').toUpperCase()}
                </div>
              )}
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold text-white truncate max-w-[110px]">
                  {user.displayName || 'Reflective Mind'}
                </span>
                <span className="text-[10px] opacity-60 text-slate-400 truncate max-w-[110px]">
                  {user.email || 'Anonymous Guest'}
                </span>
              </div>
            </div>

            <button
              id="sidebar-signout-btn"
              onClick={onSignOut}
              title="Sign Out"
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-md transition-colors"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

      </aside>

      {/* Mobile Top Header Navigation */}
      <header className="md:hidden sticky top-0 z-40 bg-slate-900 text-white border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-indigo-500 rounded-md flex items-center justify-center text-white font-bold text-sm">
            G
          </div>
          <span className="font-semibold text-base tracking-tight text-white">MindPulse</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onNewEntry}
            className="p-1.5 bg-indigo-600 text-white rounded-md text-xs font-medium flex items-center gap-1 px-2.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New</span>
          </button>

          <button
            onClick={onOpenVoiceModal}
            className="p-1.5 bg-slate-800 text-slate-300 rounded-md"
          >
            <Mic className="h-4 w-4 text-rose-400" />
          </button>

          <button
            onClick={onSignOut}
            className="p-1.5 text-slate-400 hover:text-slate-200"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-900 border-t border-slate-800 px-4 py-2 flex justify-around">
        <button
          onClick={() => setActiveTab('journals')}
          className={`flex flex-col items-center text-xs py-1 ${activeTab === 'journals' ? 'text-indigo-400 font-semibold' : 'text-slate-400'}`}
        >
          <BookOpen className="h-4 w-4 mb-0.5" />
          <span>Reflections</span>
        </button>
        <button
          onClick={() => setActiveTab('reflection')}
          className={`flex flex-col items-center text-xs py-1 ${activeTab === 'reflection' ? 'text-indigo-400 font-semibold' : 'text-slate-400'}`}
        >
          <Sparkles className="h-4 w-4 mb-0.5" />
          <span>Companion</span>
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex flex-col items-center text-xs py-1 ${activeTab === 'analytics' ? 'text-indigo-400 font-semibold' : 'text-slate-400'}`}
        >
          <BarChart3 className="h-4 w-4 mb-0.5" />
          <span>Analytics</span>
        </button>
        <button
          onClick={() => setActiveTab('search')}
          className={`flex flex-col items-center text-xs py-1 ${activeTab === 'search' ? 'text-indigo-400 font-semibold' : 'text-slate-400'}`}
        >
          <Search className="h-4 w-4 mb-0.5" />
          <span>Search</span>
        </button>
      </div>
    </>
  );
};

