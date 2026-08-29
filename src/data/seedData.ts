import type { JournalEntry } from '../types';

export function getInitialSeedEntries(userId: string): JournalEntry[] {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  return [
    {
      id: `seed-1-${userId}`,
      userId,
      title: 'Embracing Uncertainty in New Projects',
      content: 'Me: I felt a wave of self-doubt today regarding the new architecture milestone. What if I make mistakes?\n\nCompanion: It is completely natural to feel uncertainty when stretching into new technical domains. Every architect began by navigating the unfamiliar. What is one small concrete step you can take today to test your hypothesis?',
      createdAt: new Date(now - 2 * day).toISOString(),
      updatedAt: new Date(now - 2 * day).toISOString(),
      sentiment: 'Growth',
      tags: ['Career', 'Resilience', 'Mindset'],
      chatTurns: [
        {
          id: 'turn-1',
          role: 'user',
          content: 'I felt a wave of self-doubt today regarding the new architecture milestone. What if I make mistakes?',
          timestamp: new Date(now - 2 * day).toISOString(),
        },
        {
          id: 'turn-2',
          role: 'model',
          content: 'It is completely natural to feel uncertainty when stretching into new technical domains. Every architect began by navigating the unfamiliar. What is one small concrete step you can take today to test your hypothesis?',
          timestamp: new Date(now - 2 * day + 60000).toISOString(),
        },
      ],
      growthHighlights: ['Reframing self-doubt as an indicator of meaningful learning.'],
      moodScore: 8,
      isFavorite: true,
      wordCount: 54,
    },
    {
      id: `seed-2-${userId}`,
      userId,
      title: 'Morning Clarity & Grounding Walk',
      content: 'Me: Started the day with a 20-minute screen-free walk. The morning stillness helped me clear my mind from yesterday\'s notification overload.\n\nCompanion: That intentional morning boundary creates space for authentic presence. How did your energy sustain throughout the remainder of the morning?',
      createdAt: new Date(now - 1 * day).toISOString(),
      updatedAt: new Date(now - 1 * day).toISOString(),
      sentiment: 'Positive',
      tags: ['Mindfulness', 'Wellbeing', 'Habits'],
      chatTurns: [
        {
          id: 'turn-3',
          role: 'user',
          content: 'Started the day with a 20-minute screen-free walk. The morning stillness helped me clear my mind from yesterday\'s notification overload.',
          timestamp: new Date(now - 1 * day).toISOString(),
        },
        {
          id: 'turn-4',
          role: 'model',
          content: 'That intentional morning boundary creates space for authentic presence. How did your energy sustain throughout the remainder of the morning?',
          timestamp: new Date(now - 1 * day + 60000).toISOString(),
        },
      ],
      growthHighlights: ['Screen-free morning intervals directly reduce cognitive fatigue.'],
      moodScore: 9,
      isFavorite: false,
      wordCount: 48,
    },
    {
      id: `seed-3-${userId}`,
      userId,
      title: 'Navigating Collaborative Disagreements',
      content: 'Me: Had a debate during design review. I felt slightly defensive initially before remembering we share the same end goal of quality.\n\nCompanion: Pausing to recognize defensiveness in real-time is a high-order emotional skill. Choosing curiosity over confrontation preserves both the relationship and the product quality.',
      createdAt: new Date(now - 3 * day).toISOString(),
      updatedAt: new Date(now - 3 * day).toISOString(),
      sentiment: 'Reflective',
      tags: ['Communication', 'Leadership', 'Emotional Intelligence'],
      chatTurns: [
        {
          id: 'turn-5',
          role: 'user',
          content: 'Had a debate during design review. I felt slightly defensive initially before remembering we share the same end goal of quality.',
          timestamp: new Date(now - 3 * day).toISOString(),
        },
        {
          id: 'turn-6',
          role: 'model',
          content: 'Pausing to recognize defensiveness in real-time is a high-order emotional skill. Choosing curiosity over confrontation preserves both the relationship and the product quality.',
          timestamp: new Date(now - 3 * day + 60000).toISOString(),
        },
      ],
      growthHighlights: ['Choosing curiosity over defense in high-stakes discussions.'],
      moodScore: 7,
      isFavorite: false,
      wordCount: 52,
    },
  ];
}
