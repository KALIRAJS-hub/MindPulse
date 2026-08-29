import React from 'react';
import { 
  Sparkles, 
  Shield, 
  Mic, 
  Search, 
  Brain, 
  Lock, 
  ArrowRight, 
  HeartHandshake
} from 'lucide-react';

interface LandingViewProps {
  onGoogleSignIn: () => void;
  onGuestSignIn: () => void;
  isLoading: boolean;
  authError: string | null;
}

export const LandingView: React.FC<LandingViewProps> = ({
  onGoogleSignIn,
  onGuestSignIn,
  isLoading,
  authError,
}) => {
  return (
    <div className="min-h-[calc(100vh-65px)] bg-slate-50 text-slate-900 flex flex-col justify-between">
      {/* Hero Section */}
      <div className="mx-auto max-w-5xl px-4 pt-12 pb-16 sm:px-6 lg:px-8 text-center">
        
        {/* Privacy & Security Tag */}
        <div className="inline-flex items-center space-x-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs mb-8">
          <Shield className="h-3.5 w-3.5 text-emerald-600" />
          <span>Tenant-Isolated Cloud Firestore & Gemini 3.6 Reflection Engine</span>
        </div>

        {/* Display Typography */}
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-slate-900 max-w-3xl mx-auto leading-tight">
          A thoughtful companion for deeper clarity & self-growth.
        </h1>

        <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
          MindPulse transforms daily journaling into structured cognitive insights. Converse with an empathetic AI reflection partner, dictate voice notes, and track your emotional trajectory over time.
        </p>

        {/* Auth Actions Box */}
        <div className="mt-9 max-w-md mx-auto rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="space-y-3">
            {/* Google Sign In Button */}
            <button
              id="landing-google-signin-btn"
              onClick={onGoogleSignIn}
              disabled={isLoading}
              className="w-full flex items-center justify-center space-x-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] px-4 py-3 text-xs font-semibold text-white shadow-xs disabled:opacity-50 transition-all"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>{isLoading ? 'Authenticating with Firebase...' : 'Continue with Google'}</span>
            </button>

            {/* Guest Sandbox Sign In */}
            <button
              id="landing-guest-signin-btn"
              onClick={onGuestSignIn}
              disabled={isLoading}
              className="w-full flex items-center justify-center space-x-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <span>Enter Sandbox Demo Workspace</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {authError && (
            <div className="mt-4 rounded-lg bg-rose-50 p-3 text-xs text-rose-700 border border-rose-200 text-left">
              <span className="font-semibold">Authentication Note: </span>
              {authError}
            </div>
          )}

          <div className="mt-4 flex items-center justify-center space-x-4 text-[11px] text-slate-400 font-medium">
            <span className="flex items-center space-x-1">
              <Lock className="h-3 w-3 text-emerald-600" />
              <span>Owner-only Data Isolation</span>
            </span>
            <span>•</span>
            <span className="flex items-center space-x-1">
              <Shield className="h-3 w-3 text-indigo-600" />
              <span>Zero-Password Surface</span>
            </span>
          </div>
        </div>

        {/* Feature Cards Grid */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 mb-4">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">
              Empathetic AI Companion
            </h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Engage in multi-turn dialogues configured to ask clarifying questions, highlight growth patterns, and reframe cognitive distortions without judgment.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 mb-4">
              <Mic className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">
              Voice-to-Text Journaling
            </h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Record stream-of-consciousness audio thoughts. Gemini transcribes authentic emotional cadence directly into formatted journal turns.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600 mb-4">
              <Search className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">
              Semantic Vector Search
            </h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Search past entries by conceptual meaning and emotional resonance using Gemini embeddings and cosine similarity scoring.
            </p>
          </div>

        </div>

      </div>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-3">
          <div className="flex items-center space-x-2">
            <Brain className="h-4 w-4 text-indigo-600" />
            <span className="font-semibold text-slate-700">MindPulse Growth System</span>
          </div>
          <div>
            Built with Gemini 3.6, Google Cloud Run & Firebase Firestore Isolation
          </div>
        </div>
      </footer>
    </div>
  );
};
