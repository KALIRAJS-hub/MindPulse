import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  type User,
  signInAnonymously
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  deleteDoc, 
  query, 
  orderBy, 
  onSnapshot,
  serverTimestamp,
  type Unsubscribe 
} from 'firebase/firestore';
import type { JournalEntry, UserProfile } from './types';
import firebaseConfigJson from '../firebase-applet-config.json';

// Initialize Firebase App
const firebaseConfig = {
  apiKey: firebaseConfigJson.apiKey,
  authDomain: firebaseConfigJson.authDomain,
  projectId: firebaseConfigJson.projectId,
  storageBucket: firebaseConfigJson.storageBucket,
  messagingSenderId: firebaseConfigJson.messagingSenderId,
  appId: firebaseConfigJson.appId,
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

// Use named database if specified in config, otherwise default
export const db = firebaseConfigJson.firestoreDatabaseId && firebaseConfigJson.firestoreDatabaseId !== '(default)'
  ? getFirestore(app, firebaseConfigJson.firestoreDatabaseId)
  : getFirestore(app);

/**
 * Utility to strictly strip all undefined fields from objects before saving to Firestore.
 * Prevents "Function DocumentReference.setDoc() called with invalid data. Unsupported field value: undefined" error.
 */
export function sanitizePayload<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj, (key, value) => {
    return value === undefined ? null : value;
  }));
}

/**
 * Sign in using Google OAuth Popup
 */
export async function signInWithGoogle(): Promise<User> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error: any) {
    console.error('Google Sign-In failed:', error);
    // If popup is blocked in iframe sandbox, offer clear message
    throw error;
  }
}

/**
 * Quick Guest/Demo Sign-In (for preview sandbox support or offline exploration)
 */
export async function signInAsGuest(): Promise<User> {
  try {
    const result = await signInAnonymously(auth);
    return result.user;
  } catch (error) {
    console.error('Anonymous Sign-In failed:', error);
    throw error;
  }
}

/**
 * Sign out current user
 */
export async function logOut(): Promise<void> {
  await signOut(auth);
}

/**
 * Subscribe to all journal entries for a given user in real-time
 */
export function subscribeToUserJournals(
  userId: string,
  onData: (journals: JournalEntry[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const journalsRef = collection(db, 'users', userId, 'journals');
  const q = query(journalsRef, orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const entries: JournalEntry[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        entries.push({
          id: docSnap.id,
          userId: data.userId || userId,
          title: data.title || 'Untitled Reflection',
          content: data.content || '',
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt || new Date().toISOString(),
          sentiment: data.sentiment || 'Reflective',
          tags: Array.isArray(data.tags) ? data.tags : [],
          chatTurns: Array.isArray(data.chatTurns) ? data.chatTurns : [],
          growthHighlights: Array.isArray(data.growthHighlights) ? data.growthHighlights : [],
          moodScore: typeof data.moodScore === 'number' ? data.moodScore : 7,
          audioBase64: data.audioBase64 || undefined,
          audioMimeType: data.audioMimeType || undefined,
          embedding: Array.isArray(data.embedding) ? data.embedding : undefined,
          isFavorite: Boolean(data.isFavorite),
          wordCount: typeof data.wordCount === 'number' ? data.wordCount : 0,
        });
      });
      onData(entries);
    },
    (error) => {
      console.error('Firestore snapshot subscription error:', error);
      if (onError) onError(error);
    }
  );
}

/**
 * Persist or update a Journal Entry in Firestore
 */
export async function saveJournalEntry(userId: string, entry: JournalEntry): Promise<void> {
  if (!userId || !entry.id) {
    throw new Error('UserId and Entry ID are required to save journal entry');
  }

  const docRef = doc(db, 'users', userId, 'journals', entry.id);
  const cleanData = sanitizePayload({
    ...entry,
    userId,
    updatedAt: new Date().toISOString(),
  });

  await setDoc(docRef, cleanData, { merge: true });
}

/**
 * Delete a Journal Entry from Firestore
 */
export async function deleteJournalEntry(userId: string, entryId: string): Promise<void> {
  if (!userId || !entryId) return;
  const docRef = doc(db, 'users', userId, 'journals', entryId);
  await deleteDoc(docRef);
}

/**
 * Toggle favorite status of an entry
 */
export async function toggleFavoriteEntry(userId: string, entryId: string, isFavorite: boolean): Promise<void> {
  const docRef = doc(db, 'users', userId, 'journals', entryId);
  await setDoc(docRef, { isFavorite, updatedAt: new Date().toISOString() }, { merge: true });
}

/**
 * Get or initialize user profile metadata
 */
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    const profileRef = doc(db, 'users', userId);
    const snap = await getDoc(profileRef);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    return null;
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return null;
  }
}

/**
 * Save user profile state
 */
export async function saveUserProfile(userId: string, profile: Partial<UserProfile>): Promise<void> {
  const profileRef = doc(db, 'users', userId);
  const cleanProfile = sanitizePayload({
    ...profile,
    uid: userId,
    lastActive: new Date().toISOString(),
  });
  await setDoc(profileRef, cleanProfile, { merge: true });
}
