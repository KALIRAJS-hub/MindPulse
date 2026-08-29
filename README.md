# MindPulse AI Journaling & Growth Application

MindPulse is a privacy-first, full-stack AI journaling and cognitive growth application combining Google Gemini 2.5/Flash reflection companion models with Cloud Firestore for secure, tenant-isolated personal journaling.

---

## Architecture & Features

1. **User Identity & Strict Tenant Isolation**
   - Firebase Authentication (Google Sign-In & Anonymous Sandbox mode).
   - Cloud Firestore security rules restricting reads/writes exclusively to owner paths (`/users/{userId}/*`).

2. **Empathetic AI Reflection Companion**
   - Multi-turn constructive conversation with Gemini (`gemini-2.5-flash` with fallback ladder to `gemini-2.0-flash`, `gemini-1.5-flash`, `gemini-2.5-pro`).
   - Grounded persona focused on clarifying questions, growth highlights, and cognitive reframing.

3. **Automated Structured JSON Tagging & Sentiment**
   - Parallel generation extracting emotional sentiment (`Positive`, `Neutral`, `Reflective`, `Anxious`, `Growth`), topic tags, and mood scores (1-10) using Gemini structured outputs.

4. **Multimodal Voice-to-Text Entry**
   - Real-time stream-of-consciousness audio recorder with waveform visualization and verbatim Gemini transcription.

5. **Conceptual Vector Semantic Search**
   - Dense text embeddings via `text-embedding-004` and client-side cosine similarity calculation for meaning-based recall.

6. **Growth Analytics & Cognitive Synthesis**
   - Recharts mood trajectory timeline, sentiment distribution, tag clouds, and AI-synthesized Weekly Growth reports.

---

## Firestore Security Rules

Deploy the owner-bound security rules in `firestore.rules`:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

---

## Google Cloud Secret Manager & IAM Bindings

To securely configure API credentials without hardcoding secrets:

```bash
# 1. Create the GEMINI_API_KEY secret in Secret Manager
gcloud secrets create GEMINI_API_KEY --replication-policy="automatic"

# 2. Add your Gemini API key secret version
echo -n "YOUR_GEMINI_API_KEY" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# 3. Grant the Cloud Run default service account permission to access the secret
gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:YOUR_PROJECT_NUMBER-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

---

## Cloud Run Deployment Flow

```bash
# 1. Build and deploy container to Google Cloud Run
gcloud run deploy mindpulse-ai-journal \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-secrets=GEMINI_API_KEY=GEMINI_API_KEY:latest

# 2. Update service with campaign verification label
gcloud run services update mindpulse-ai-journal \
  --update-labels=dev-tutorial=cloud-run-ai-challenge \
  --region us-central1
```

---

## Local Development

```bash
# Install dependencies
npm install

# Start local full-stack server
npm run dev

# Build production bundle
npm run build

# Start production server
npm start
```
