import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { 
  auth, 
  signInWithGoogle, 
  signInAsGuest, 
  logOut, 
  subscribeToUserJournals, 
  saveJournalEntry, 
  deleteJournalEntry, 
  toggleFavoriteEntry,
  getUserProfile,
  saveUserProfile
} from './firebase';
import type { JournalEntry, SentimentType, UserProfile } from './types';
import { getInitialSeedEntries } from './data/seedData';
import { Navbar } from './components/Navbar';
import { LandingView } from './components/LandingView';
import { JournalList } from './components/JournalList';
import { ReflectionChat } from './components/ReflectionChat';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { SemanticSearchModal } from './components/SemanticSearchModal';
import { AudioVoiceModal } from './components/AudioVoiceModal';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // App Navigation & Active State
  const [activeTab, setActiveTab] = useState<'journals' | 'reflection' | 'analytics' | 'search'>('journals');
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [activeEntry, setActiveEntry] = useState<JournalEntry | null>(null);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  // Track Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      setAuthError(null);

      if (currentUser) {
        // Fetch or create user profile
        const profile = await getUserProfile(currentUser.uid);
        if (profile) {
          setUserProfile(profile);
        } else {
          const newProfile: UserProfile = {
            uid: currentUser.uid,
            displayName: currentUser.displayName,
            email: currentUser.email,
            photoURL: currentUser.photoURL,
            streakDays: 1,
            totalJournals: 0,
            lastActive: new Date().toISOString(),
          };
          setUserProfile(newProfile);
          await saveUserProfile(currentUser.uid, newProfile);
        }
      } else {
        setUserProfile(null);
        setJournals([]);
        setActiveEntry(null);
      }
    });

    return () => unsubscribe();
  }, []);

  // Subscribe to user journals from Cloud Firestore in real time
  useEffect(() => {
    if (!user) return;

    const unsubscribe = subscribeToUserJournals(
      user.uid,
      async (entries) => {
        if (entries.length === 0) {
          // If brand new user with no journals, populate initial starter seed reflections
          const seedEntries = getInitialSeedEntries(user.uid);
          setJournals(seedEntries);
          for (const seed of seedEntries) {
            await saveJournalEntry(user.uid, seed).catch(() => {});
          }
        } else {
          setJournals(entries);
        }
      },
      (error) => {
        console.warn('Firestore subscription error (fallback to local state):', error);
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Auth Handlers
  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      console.error('Google Sign-In Error:', err);
      if (err?.code === 'auth/popup-blocked' || err?.code === 'auth/cancelled-popup-request') {
        setAuthError('Popup was blocked by the browser. You can click "Enter Sandbox Demo Workspace" to test directly.');
      } else {
        setAuthError(err?.message || 'Google Sign-In failed. Try the Sandbox Demo button.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGuestSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInAsGuest();
    } catch (err: any) {
      console.error('Guest Sign-In Error:', err);
      setAuthError(err?.message || 'Failed to initialize Sandbox workspace.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logOut();
      setActiveTab('journals');
    } catch (err) {
      console.error('Sign Out failed:', err);
    }
  };

  // Create new journal reflection entry
  const handleCreateNewEntry = (initialPrompt?: string, audioBase64?: string) => {
    if (!user) return;
    const now = new Date().toISOString();
    const newEntry: JournalEntry = {
      id: `entry-${Date.now()}`,
      userId: user.uid,
      title: 'New Reflection',
      content: initialPrompt ? `Spoken Note: ${initialPrompt}` : '',
      createdAt: now,
      updatedAt: now,
      sentiment: 'Reflective',
      tags: ['Daily Reflection'],
      chatTurns: initialPrompt
        ? [
            {
              id: `turn-${Date.now()}-user`,
              role: 'user',
              content: initialPrompt,
              timestamp: now,
            },
          ]
        : [],
      moodScore: 7,
      isFavorite: false,
      wordCount: initialPrompt ? initialPrompt.split(/\s+/).filter(Boolean).length : 0,
      audioBase64,
    };

    setActiveEntry(newEntry);
    setActiveTab('reflection');
    saveJournalEntry(user.uid, newEntry).catch(console.error);
  };

  // Save entry handler
  const handleSaveEntry = async (updatedEntry: JournalEntry) => {
    if (!user) return;
    setActiveEntry(updatedEntry);
    await saveJournalEntry(user.uid, updatedEntry);
  };

  // Delete entry handler
  const handleDeleteEntry = async (id: string) => {
    if (!user) return;
    if (activeEntry?.id === id) {
      setActiveEntry(null);
      setActiveTab('journals');
    }
    await deleteJournalEntry(user.uid, id);
  };

  // Toggle favorite
  const handleToggleFavorite = async (id: string, isFav: boolean) => {
    if (!user) return;
    await toggleFavoriteEntry(user.uid, id, isFav);
  };

  // Open entry in reflection room
  const handleSelectEntry = (entry: JournalEntry) => {
    setActiveEntry(entry);
    setActiveTab('reflection');
  };

  // Handle voice note transcription from voice modal
  const handleVoiceTranscriptionComplete = (transcription: string, audioBase64?: string) => {
    handleCreateNewEntry(transcription, audioBase64);
  };

  // Compute active streak
  const streakDays = userProfile?.streakDays || Math.max(1, Math.min(14, journals.length));

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F3F4F6] text-slate-900">
        <div className="flex flex-col items-center space-y-3 bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          <span className="font-semibold text-sm tracking-tight text-slate-700">Loading Workspace...</span>
        </div>
      </div>
    );
  }

  // Not logged in: Show landing page
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F3F4F6] font-sans text-slate-900 antialiased selection:bg-indigo-500 selection:text-white">
        <LandingView
          onGoogleSignIn={handleGoogleSignIn}
          onGuestSignIn={handleGuestSignIn}
          isLoading={authLoading}
          authError={authError}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-[#F3F4F6] font-sans text-slate-900 antialiased selection:bg-indigo-500 selection:text-white">
      
      {/* Sidebar Navigation */}
      <Navbar
        user={user}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onNewEntry={() => handleCreateNewEntry()}
        onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
        onSignOut={handleSignOut}
        streakDays={streakDays}
        totalJournals={journals.length}
      />

      {/* Main Workspace */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto max-h-screen">
        {activeTab === 'journals' && (
          <JournalList
            journals={journals}
            onSelectEntry={handleSelectEntry}
            onNewEntry={() => handleCreateNewEntry()}
            onDeleteEntry={handleDeleteEntry}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {activeTab === 'reflection' && (
          <ReflectionChat
            entry={
              activeEntry || {
                id: `entry-${Date.now()}`,
                userId: user.uid,
                title: 'Evening Reflection',
                content: '',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                sentiment: 'Reflective',
                tags: ['Daily Reflection'],
                chatTurns: [],
                moodScore: 7,
                wordCount: 0,
              }
            }
            onSaveEntry={handleSaveEntry}
            onBack={() => setActiveTab('journals')}
            userId={user.uid}
            onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
            recentJournals={journals}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsDashboard
            journals={journals}
            streakDays={streakDays}
          />
        )}

        {activeTab === 'search' && (
          <SemanticSearchModal
            journals={journals}
            onSelectEntry={handleSelectEntry}
            onNewEntry={() => handleCreateNewEntry()}
          />
        )}
      </main>

      {/* Voice Dictation Modal */}
      <AudioVoiceModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        onTranscriptionComplete={handleVoiceTranscriptionComplete}
      />

    </div>
  );
}
