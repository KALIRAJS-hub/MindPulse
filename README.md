# MindPulse AI Journal — Production Architecture & Engineering Guide

MindPulse is a privacy-first, full-stack AI journaling and cognitive growth application combining Google Gemini 3.6/Flash reflection companion models with Cloud Firestore for secure, tenant-isolated personal journaling.

---

## 📐 System Architecture & Flow Diagrams

### 1. High-Level System Architecture

```text
+-----------------------------------------------------------------------------------+
|                                 CLIENT TIER (React 18 + Vite)                     |
|                                                                                   |
|  +-------------------+  +--------------------+  +-------------------------------+ |
|  |  Reflection Chat  |  |  Audio Voice Modal |  |  Semantic Search & Analytics  | |
|  |  (Multi-Turn AI)  |  |  (MediaRecorder)   |  |  (Cosine Sim + Recharts)      | |
|  +---------+---------+  +---------+----------+  +---------------+---------------+ |
|            |                      |                             |                 |
|            |                      |                             |                 |
+------------|----------------------|-----------------------------|-----------------+
             |                      |                             |
             v                      v                             v
+-----------------------------------------------------------------------------------+
|                         SECURE BACKEND SERVICE (Express on Cloud Run)             |
|                                                                                   |
|  * Port: 3000 (0.0.0.0) | Top-Level JSON Body Parser (30MB Limit)                 |
|                                                                                   |
|  +---------------------+  +---------------------+  +----------------------------+ |
|  | /api/chat/reflect   |  | /api/transcribe     |  | /api/embeddings            | |
|  | /api/extract-meta   |  | (Audio Multimodal)  |  | /api/synthesize-insights   | |
|  +----------+----------+  +----------+----------+  +-------------+--------------+ |
|             |                        |                           |                |
|             +------------------------+---------------------------+                |
|                                      |                                            |
|                                      v                                            |
|                       +-------------------------------+                           |
|                       |   Lazy GoogleGenAI Client     |                           |
|                       |  (process.env.GEMINI_API_KEY) |                           |
|                       +---------------+---------------+                           |
|                                       |                                           |
+---------------------------------------|-------------------------------------------+
                                        |
                 +----------------------+----------------------+
                 |                                             |
                 v                                             v
+------------------------------------+       +------------------------------------+
|         GOOGLE GEMINI API          |       |     GOOGLE CLUSTER INFRASTRUCTURE  |
|                                    |       |                                    |
| * Primary: gemini-3.6-flash        |       | * Cloud Secret Manager             |
| * Fallback: gemini-3.1-flash-lite  |       |   (GEMINI_API_KEY IAM Accessor)    |
| * Alias: gemini-flash-latest       |       | * Cloud Firestore                  |
| * Deep Reasoning: gemini-3.7-flash |       |   (Tenant-Isolated Security Rules) |
| * Voice: gemini-3.5-transcribe     |       | * Google Cloud Run                 |
| * Embed: gemini-embedding-2-preview|       |   (dev-tutorial campaign label)    |
+------------------------------------+       +------------------------------------+
```

---

### 2. Multi-Turn AI Reflection & Auto-Tagging Flow

```text
User Input (Text/Voice)
        |
        v
[Client App] ---> POST /api/chat/reflect (History + New Message)
                        |
                        v
               [Server Model Ladder]
               ├── 1. gemini-3.6-flash (Primary)
               ├── 2. gemini-3.1-flash-lite (HA Fallback)
               ├── 3. gemini-flash-latest (Dynamic Alias)
               └── 4. gemini-3.7-flash (Deep Reasoning)
                        |
                        v
               AI Empathetic Response Streamed to Client
                        |
        +---------------+---------------+
        |                               |
        v                               v
POST /api/extract-meta          POST /api/embeddings
(Sentiment, Mood Score, Tags)   (256-Dim Semantic Vector)
        |                               |
        +---------------+---------------+
                        |
                        v
         Sanitize Payload (Zero-Undefined)
                        |
                        v
      Firestore setDoc/updateDoc under /users/{userId}/journals/{journalId}
```

---

### 3. Voice-to-Text Multimodal Pipeline

```text
[User Microhpone] ──(MediaRecorder API)──> WebM / WAV Audio Blob
                                                    |
                                                    v
                                           Base64 Audio Encoding
                                                    |
                                                    v
                                           POST /api/transcribe
                                                    |
                                                    v
                                  [Gemini Transcribe Ladder]
                                  ├── 1. gemini-3.5-transcribe
                                  ├── 2. gemini-3.6-flash (Multimodal)
                                  └── 3. gemini-3.1-flash-lite
                                                    |
                                                    v
                                  Verbatim Text Transcript Returned
                                                    |
                                                    v
                                    Appended to Active Reflection Turn
```

---

### 4. Semantic Search & Conceptual Vector Retrieval

```text
User Search Query (e.g., "Overcoming imposter syndrome")
        |
        v
POST /api/embeddings ──> [gemini-embedding-2-preview]
                              | (Fallback if 429/Unavailable)
                              v
                     [256-Dim Semantic Hash Vectorizer]
                              |
                              v
                   Normalized Query Vector
                              |
                              v
  Calculate Cosine Similarity against all cached Firestore Journal Embeddings
                              |
                              v
    Ranked Result Cards with % Conceptual Match Score & Highlighted Snippets
```

---

## 📁 Repository Structure & File Guide

```text
├── .env.example                  # Environment variable blueprint for local & production secrets
├── .gitignore                    # Node modules, build artifacts, and secret exclusions
├── README.md                     # Complete production architecture, security, and setup guide
├── firebase-applet-config.json   # Provisioned Firebase application and project configuration
├── firebase-blueprint.json       # Firestore database collections schema and indexing blueprint
├── firestore.rules               # Strict owner-isolated database security rules
├── index.html                    # Single-page HTML entry point with synchronized OpenGraph metadata
├── metadata.json                 # AI Studio applet capabilities and hardware permission declarations
├── package.json                  # Dependencies, build scripts (Vite + esbuild CJS server bundling)
├── server.ts                     # Full-stack Express API proxy with Gemini Fallback & Static Serving
├── tsconfig.json                 # TypeScript compiler configuration
├── vite.config.ts                # Vite frontend bundler configuration with Tailwind CSS plugin
└── src/
    ├── main.tsx                  # React application DOM root bootstrap
    ├── App.tsx                   # Main state container, auth session manager, and view router
    ├── firebase.ts               # Client Firebase SDK initialization with offline fallback memory
    ├── index.css                 # Tailwind CSS 4 theme imports and design token variables
    ├── types.ts                  # Shared TypeScript interfaces for Journals, Analytics, and Auth
    ├── components/
    │   ├── AnalyticsDashboard.tsx # Mood charts, sentiment distribution, and AI Growth Synthesis
    │   ├── AudioVoiceModal.tsx    # Live voice recorder with visual waveform and transcription trigger
    │   ├── JournalList.tsx        # Searchable, filterable journal cards with favorites & sentiment tags
    │   ├── LandingView.tsx        # Authentication landing view with Google Sign-In & Sandbox mode
    │   ├── Navbar.tsx             # Responsive header with navigation tabs, user badge, and actions
    │   ├── ReflectionChat.tsx     # Multi-turn conversational companion interface with AI tools
    │   └── SemanticSearchModal.tsx# Conceptual vector search modal with cosine similarity ranking
    └── utils/
        └── cosineSimilarity.ts   # Vector math calculations and unit-norm dot-product evaluation
```

---

## 🛡️ Firestore Security Rules

Tenant isolation is enforced in `firestore.rules`. User documents are readable and writable **only** by the authenticated user whose `request.auth.uid` matches the document path.

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Isolated tenant namespace for journal entries and user metrics
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Interactions sub-collection isolation
    match /users/{userId}/interactions/{interactionId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

To deploy the rules to Firebase:
```bash
firebase deploy --only firestore:rules
```

---

## 🔐 Google Cloud Secret Manager & IAM Bindings

To securely configure credentials without hardcoding API keys into container source code:

```bash
# 1. Create the GEMINI_API_KEY secret in Secret Manager
gcloud secrets create GEMINI_API_KEY --replication-policy="automatic"

# 2. Populate your Gemini API key
echo -n "YOUR_GEMINI_API_KEY" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# 3. Grant the Cloud Run runtime service account permission to read the secret
gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:YOUR_PROJECT_NUMBER-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

---

## 🚀 Cloud Run Deployment Flow

Deploy the containerized full-stack application directly to Google Cloud Run with automated secret injection and challenge verification labeling:

```bash
# 1. Build and deploy container to Google Cloud Run
gcloud run deploy mindpulse-ai-journal \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-secrets=GEMINI_API_KEY=GEMINI_API_KEY:latest

# 2. Apply mandatory campaign verification label
gcloud run services update mindpulse-ai-journal \
  --update-labels=dev-tutorial=cloud-run-ai-challenge \
  --region us-central1
```

---

## 💻 How to Test Locally

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- **Gemini API Key**: From [Google AI Studio](https://aistudio.google.com/)

### Step 1: Clone and Configure Environment

```bash
# Clone the repository
git clone <YOUR_REPO_URL>
cd mindpulse-ai-journal

# Copy example environment file
cp .env.example .env

# Open .env and add your Gemini API Key:
# GEMINI_API_KEY="AIzaSy..."
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Start the Development Server

```bash
npm run dev
```

The unified full-stack development server boots on `http://localhost:3000` with Express handling `/api/*` endpoints and Vite providing frontend HMR.

### Step 4: Verify Production Build & Bundle

```bash
# Build Vite frontend assets and bundle server.ts to dist/server.cjs
npm run build

# Launch the production CommonJS bundle
npm start
```

---

## 🧪 Comprehensive QA & Functional Walkthrough

Use this step-by-step testing matrix to verify all user flows:

### Test Case 1: Authentication & Tenant Isolation
1. Launch the app at `http://localhost:3000`.
2. On the **Landing View**, click **"Explore Sandbox Mode"** or **"Sign in with Google"**.
3. Verify that the app transitions into the main dashboard and displays the active user badge in the navigation bar.
4. Open the browser DevTools Console to confirm that all Firestore requests target the isolated path `/users/<USER_UID>/journals`.

### Test Case 2: Multi-Turn AI Reflection
1. Click **"New Reflection"** in the navigation bar.
2. Enter an initial journal thought (e.g., *"I'm feeling overwhelmed with project deadlines and need a constructive plan."*) and press **Enter**.
3. Verify:
   - User message bubble appears immediately.
   - AI reflection companion responds empathetically with clarifying questions and perspective reframes.
   - Automatic metadata extraction tags the entry with sentiment (e.g., `Reflective` / `Anxious`), a mood score (1-10), and relevant topic tags.
4. Send a follow-up response in the same dialogue to confirm multi-turn context retention.

### Test Case 3: Multimodal Voice Recording & Transcription
1. In the reflection dialogue, click the **Microphone** icon.
2. Grant microphone permission if prompted.
3. Record a 5-10 second spoken reflection and observe the real-time audio visualizer.
4. Click **"Transcribe & Enter Reflection"**.
5. Verify that `/api/transcribe` converts the audio to verbatim text and populates the chat input buffer.

### Test Case 4: Semantic Vector Search
1. Click **"Search"** in the navigation bar or press `Ctrl + K` / `Cmd + K`.
2. Enter a conceptual thought (e.g., *"moments where I overcame doubt"*) or click a pre-built prompt.
3. Verify that the backend computes embedding vectors and ranks past journal entries by **% Conceptual Match** using cosine similarity.
4. Click on a search result to immediately load the full reflection dialogue.

### Test Case 5: Growth Analytics & AI Weekly Synthesis
1. Navigate to **"Analytics"** in the navigation bar.
2. Verify:
   - **Mood Trajectory Chart** renders historical mood points over time.
   - **Sentiment Distribution** displays the breakdown across `Positive`, `Growth`, `Reflective`, `Neutral`, and `Anxious`.
   - **Cognitive Tag Cloud** displays top recurring life themes.
3. Click **"Generate AI Growth Synthesis"**.
4. Verify that Gemini generates a comprehensive weekly growth report featuring:
   - Summary Headline
   - Key Themes
   - Emotional Trajectory
   - Breakthroughs & Insights
   - Suggested Action Item
