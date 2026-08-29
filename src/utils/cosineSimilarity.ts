/**
 * Compute cosine similarity between two numeric vectors
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (!vecA || !vecB || vecA.length === 0 || vecB.length === 0) return 0;
  
  const minLen = Math.min(vecA.length, vecB.length);
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < minLen; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Format sentiment to badge color classes
 */
export function getSentimentBadgeColor(sentiment: string): { bg: string; text: string; border: string } {
  switch (sentiment) {
    case 'Growth':
      return { bg: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300', text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-500/30' };
    case 'Positive':
      return { bg: 'bg-amber-500/10 text-amber-700 dark:text-amber-300', text: 'text-amber-600 dark:text-amber-400', border: 'border-amber-500/30' };
    case 'Reflective':
      return { bg: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300', text: 'text-indigo-600 dark:text-indigo-400', border: 'border-indigo-500/30' };
    case 'Anxious':
      return { bg: 'bg-rose-500/10 text-rose-700 dark:text-rose-300', text: 'text-rose-600 dark:text-rose-400', border: 'border-rose-500/30' };
    case 'Neutral':
    default:
      return { bg: 'bg-slate-500/10 text-slate-700 dark:text-slate-300', text: 'text-slate-600 dark:text-slate-400', border: 'border-slate-500/30' };
  }
}
