export type SentimentType = 'Positive' | 'Neutral' | 'Reflective' | 'Anxious' | 'Growth';

export interface ChatTurn {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  audioDuration?: number;
}

export interface JournalEntry {
  id: string;
  userId: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  sentiment: SentimentType;
  tags: string[];
  chatTurns: ChatTurn[];
  growthHighlights?: string[];
  moodScore?: number; // 1 to 10
  audioBase64?: string;
  audioMimeType?: string;
  embedding?: number[];
  isFavorite?: boolean;
  wordCount?: number;
}

export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  streakDays: number;
  totalJournals: number;
  lastActive: string;
}

export interface WeeklyGrowthReport {
  summaryHeadline: string;
  keyThemes: string[];
  emotionalTrajectory: string;
  growthBreakthroughs: string[];
  suggestedReflections: string[];
  recommendedAction: string;
  generatedAt: string;
}

export interface SentimentStats {
  Positive: number;
  Neutral: number;
  Reflective: number;
  Anxious: number;
  Growth: number;
}
