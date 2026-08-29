import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  Send, 
  Mic, 
  Square, 
  ArrowLeft, 
  Download, 
  Copy, 
  Check, 
  Lightbulb, 
  Loader2, 
  Smile,
  Tag,
  AlertCircle,
  TrendingUp,
  BrainCircuit,
  MessageSquare
} from 'lucide-react';
import type { JournalEntry, ChatTurn, SentimentType } from '../types';
import { getSentimentBadgeColor } from '../utils/cosineSimilarity';

interface ReflectionChatProps {
  entry: JournalEntry;
  onSaveEntry: (updatedEntry: JournalEntry) => Promise<void>;
  onBack: () => void;
  userId: string;
  onOpenVoiceModal?: () => void;
  recentJournals?: JournalEntry[];
}

const INSPIRATION_PROMPTS = [
  'What gave me genuine energy or focus today?',
  'Unpacking a difficult decision or hesitation I am facing.',
  'What is one limiting belief I want to reframe today?',
  'Reflecting on a recent relationship dynamic or conversation.',
];

export const ReflectionChat: React.FC<ReflectionChatProps> = ({
  entry: initialEntry,
  onSaveEntry,
  onBack,
  userId,
  onOpenVoiceModal,
}) => {
  const [entry, setEntry] = useState<JournalEntry>(initialEntry);
  const [inputMessage, setInputMessage] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setEntry(initialEntry);
  }, [initialEntry.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [entry.chatTurns, isGenerating]);

  // Audio Recording Logic
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await handleAudioTranscribe(audioBlob);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingDuration(0);

      timerRef.current = window.setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Microphone access error:', err);
      alert('Microphone access is required for voice reflection notes.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const handleAudioTranscribe = async (audioBlob: Blob) => {
    setIsTranscribing(true);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
        const base64Audio = reader.result as string;

        const response = await fetch('/api/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioBase64: base64Audio,
            mimeType: audioBlob.type || 'audio/webm',
            contextHint: entry.title,
          }),
        });

        if (!response.ok) {
          throw new Error('Audio transcription service failed');
        }

        const data = await response.json();
        if (data.transcription) {
          setInputMessage((prev) => (prev ? `${prev} ${data.transcription}` : data.transcription));
        }
        setIsTranscribing(false);
      };
    } catch (err: any) {
      console.error('Transcription error:', err);
      setIsTranscribing(false);
      setSaveError('Failed to transcribe audio note. Please try speaking again.');
    }
  };

  // Send Chat Reflection Message
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isGenerating) return;

    setInputMessage('');
    setSaveError(null);

    const userTurn: ChatTurn = {
      id: `turn-${Date.now()}-user`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    const updatedTurns = [...entry.chatTurns, userTurn];
    
    // Auto update title if first message and untitled
    let updatedTitle = entry.title;
    if ((entry.title === 'New Reflection' || entry.title === 'Evening Reflection') && updatedTurns.length === 1) {
      updatedTitle = text.slice(0, 40) + (text.length > 40 ? '...' : '');
    }

    const newContent = updatedTurns.map(t => `${t.role === 'user' ? 'Me' : 'Companion'}: ${t.content}`).join('\n\n');

    const interimEntry: JournalEntry = {
      ...entry,
      title: updatedTitle,
      content: newContent,
      chatTurns: updatedTurns,
      wordCount: newContent.split(/\s+/).filter(Boolean).length,
      updatedAt: new Date().toISOString(),
    };

    setEntry(interimEntry);
    setIsGenerating(true);

    try {
      // 1. Generate multi-turn reflection and structured metadata from Gemini
      const response = await fetch('/api/chat/reflect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedTurns.map((t) => ({ role: t.role, content: t.content })),
          tone: 'empathetic',
          currentTags: entry.tags,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to receive companion reflection');
      }

      const data = await response.json();

      const aiTurn: ChatTurn = {
        id: `turn-${Date.now()}-model`,
        role: 'model',
        content: data.reply || 'I hear you deeply. How does exploring that feel right now?',
        timestamp: new Date().toISOString(),
      };

      const finalTurns = [...updatedTurns, aiTurn];
      const finalContent = finalTurns.map(t => `${t.role === 'user' ? 'Me' : 'Companion'}: ${t.content}`).join('\n\n');

      const growthHighlights = entry.growthHighlights ? [...entry.growthHighlights] : [];
      if (data.growthInsight && !growthHighlights.includes(data.growthInsight)) {
        growthHighlights.push(data.growthInsight);
      }

      // Generate embedding in background for semantic search
      let embedding = entry.embedding;
      try {
        const embRes = await fetch('/api/embeddings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: `${updatedTitle}\n${finalContent}` }),
        });
        if (embRes.ok) {
          const embData = await embRes.json();
          if (embData.embedding) {
            embedding = embData.embedding;
          }
        }
      } catch (embErr) {
        console.warn('Embedding generation warning:', embErr);
      }

      const finalEntry: JournalEntry = {
        ...entry,
        title: updatedTitle,
        content: finalContent,
        chatTurns: finalTurns,
        tags: Array.isArray(data.tags) && data.tags.length > 0 ? Array.from(new Set([...entry.tags, ...data.tags])) : entry.tags,
        sentiment: (data.sentiment as SentimentType) || entry.sentiment,
        growthHighlights,
        moodScore: data.moodScore || entry.moodScore || 7,
        wordCount: finalContent.split(/\s+/).filter(Boolean).length,
        embedding,
        updatedAt: new Date().toISOString(),
      };

      setEntry(finalEntry);
      
      // Auto-persist to Cloud Firestore
      setIsSaving(true);
      await onSaveEntry(finalEntry);
      setIsSaving(false);

    } catch (err: any) {
      console.error('Error during reflection generation:', err);
      setSaveError(err?.message || 'Error communicating with AI Companion. Please try again.');
    } finally {
      setIsGenerating(false);
      setIsSaving(false);
    }
  };

  // Copy full reflection
  const handleCopy = () => {
    const formatted = `# ${entry.title}\nDate: ${new Date(entry.createdAt).toLocaleDateString()}\nSentiment: ${entry.sentiment}\nTags: ${entry.tags.join(', ')}\n\n` +
      entry.chatTurns.map(t => `**${t.role === 'user' ? 'Me' : 'MindPulse Companion'}**:\n${t.content}`).join('\n\n');
    navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Download Markdown file
  const handleDownload = () => {
    const formatted = `# ${entry.title}\nDate: ${new Date(entry.createdAt).toISOString()}\nSentiment: ${entry.sentiment}\nTags: ${entry.tags.join(', ')}\n\n` +
      entry.chatTurns.map(t => `### ${t.role === 'user' ? 'Reflective Thought' : 'AI Companion'}\n${t.content}`).join('\n\n');
    const blob = new Blob([formatted], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${entry.title.toLowerCase().replace(/[^a-z0-9]/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sentimentStyle = getSentimentBadgeColor(entry.sentiment);
  const primaryGrowthInsight = entry.growthHighlights?.[entry.growthHighlights.length - 1] || 
    'Acknowledge internal tension as an invitation to clarity rather than a roadblock.';

  return (
    <div className="flex flex-col h-full bg-[#F3F4F6]">
      
      {/* Top Header Bar */}
      <div className="h-16 border-b border-slate-200 px-6 sm:px-8 flex items-center justify-between bg-white shrink-0">
        <div className="flex items-center space-x-3">
          <button
            id="reflection-back-btn"
            onClick={onBack}
            className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reflections</span>
          </button>

          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Active Reflection Session
            </span>
            <input
              id="reflection-title-input"
              type="text"
              value={entry.title}
              onChange={(e) => setEntry({ ...entry, title: e.target.value })}
              onBlur={() => onSaveEntry(entry)}
              placeholder="Reflection Title..."
              className="text-base sm:text-lg font-bold text-slate-900 bg-transparent border-none focus:outline-none focus:ring-0 p-0 max-w-[240px] sm:max-w-md truncate"
            />
          </div>
        </div>

        {/* Right Status Badges & Controls */}
        <div className="flex items-center space-x-2.5">
          {/* Cloud Synced Badge */}
          <div className="flex items-center gap-1.5 px-3 py-1 bg-green-50 border border-green-200 rounded-full text-green-700 text-[10px] font-bold tracking-wider uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span>{isSaving ? 'Syncing...' : 'Cloud Synced'}</span>
          </div>

          {/* Markdown Copy & Download */}
          <button
            id="reflection-copy-btn"
            onClick={handleCopy}
            title="Copy Markdown"
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
          </button>

          <button
            id="reflection-download-btn"
            onClick={handleDownload}
            title="Download Markdown"
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <Download className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Split Intelligence Layout */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Main Central Conversation Stream */}
        <div className="flex-1 flex flex-col justify-between overflow-y-auto p-4 sm:p-8 max-w-4xl mx-auto w-full">
          
          {/* Conversation Bubbles */}
          <div className="space-y-6 flex-1">
            {entry.chatTurns.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center bg-white rounded-2xl border border-slate-200 p-8 shadow-xs">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-4 shadow-xs">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 tracking-tight">
                  Welcome to your Reflection Session
                </h3>
                <p className="mt-1.5 text-xs text-slate-500 max-w-md leading-relaxed">
                  MindPulse is ready to help you deconstruct thoughts, gain perspective, and uncover growth insights.
                </p>

                {/* Prompt Inspiration Chips */}
                <div className="mt-6 flex flex-wrap justify-center gap-2 max-w-xl">
                  {INSPIRATION_PROMPTS.map((prompt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(prompt)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-900 transition-all text-left"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              entry.chatTurns.map((turn) => {
                const isUser = turn.role === 'user';
                return (
                  <div
                    key={turn.id}
                    className={`flex gap-3 sm:gap-4 max-w-2xl ${isUser ? 'ml-auto flex-row-reverse' : ''}`}
                  >
                    {/* Avatar */}
                    {isUser ? (
                      <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-white shrink-0 text-xs font-bold shadow-xs">
                        U
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white shrink-0 shadow-xs">
                        <Sparkles className="h-4 w-4" />
                      </div>
                    )}

                    {/* Message Bubble Card */}
                    <div
                      className={`p-4 rounded-2xl shadow-xs text-sm leading-relaxed ${
                        isUser
                          ? 'bg-slate-900 text-white rounded-tr-none'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none space-y-2'
                      }`}
                    >
                      <div className="whitespace-pre-wrap">{turn.content}</div>
                      <div className={`text-[10px] mt-1 ${isUser ? 'text-slate-400 text-right' : 'text-slate-400'}`}>
                        {new Date(turn.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            {/* AI Reflecting Indicator */}
            {isGenerating && (
              <div className="flex gap-4 max-w-2xl">
                <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white shrink-0">
                  <Sparkles className="h-4 w-4 animate-spin" />
                </div>
                <div className="p-4 bg-white border border-slate-200 rounded-2xl rounded-tl-none shadow-xs text-xs text-slate-600 flex items-center space-x-2">
                  <div className="flex space-x-1.5">
                    <div className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce" />
                    <div className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.2s]" />
                    <div className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.4s]" />
                  </div>
                  <span className="font-medium text-slate-700">MindPulse is synthesizing thoughts...</span>
                </div>
              </div>
            )}

            {saveError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <AlertCircle className="h-4 w-4 text-rose-500 shrink-0" />
                  <span>{saveError}</span>
                </div>
                <button
                  onClick={() => handleSendMessage()}
                  className="rounded bg-rose-600 px-2 py-1 text-white font-medium hover:bg-rose-700 text-xs"
                >
                  Retry
                </button>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Input Control Box */}
          <div className="relative mt-6 bg-white border border-slate-200 rounded-2xl p-3 shadow-xs focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-transparent transition-all space-y-2">
            
            {/* Recording Active Notice */}
            {isRecording && (
              <div className="flex items-center justify-between rounded-xl bg-rose-50 px-3 py-2 border border-rose-200 text-xs font-semibold text-rose-700">
                <div className="flex items-center space-x-2">
                  <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                  <span>Recording Voice Reflection ({recordingDuration}s)...</span>
                </div>
                <button
                  onClick={stopRecording}
                  className="px-2.5 py-1 bg-rose-600 text-white rounded-md text-xs font-medium"
                >
                  Finish
                </button>
              </div>
            )}

            <textarea
              id="reflection-chat-input"
              rows={2}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              placeholder="Reflect on your current thoughts or emotions... (Enter to send, Shift+Enter for newline)"
              disabled={isGenerating || isTranscribing}
              className="w-full resize-none border-none bg-transparent p-1 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-0"
            />

            {/* Bottom Input Toolbar */}
            <div className="flex items-center justify-between pt-1 border-t border-slate-100">
              <div className="flex items-center space-x-2">
                <button
                  id="reflection-mic-btn"
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={isGenerating || isTranscribing}
                  title="Record Spoken Note"
                  className={`p-1.5 rounded-lg border transition-all text-xs flex items-center gap-1.5 font-medium ${
                    isRecording 
                      ? 'bg-rose-600 text-white border-rose-600' 
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Mic className={`h-3.5 w-3.5 ${isRecording ? 'text-white' : 'text-rose-500'}`} />
                  <span>{isRecording ? 'Stop Mic' : 'Voice Dictate'}</span>
                </button>

                <span className="text-[11px] text-slate-400">
                  {entry.wordCount} words
                </span>
              </div>

              <button
                id="reflection-send-btn"
                onClick={() => handleSendMessage()}
                disabled={!inputMessage.trim() || isGenerating || isTranscribing}
                className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white rounded-xl font-medium text-xs shadow-xs disabled:opacity-40 transition-all"
              >
                {isGenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                <span>Send</span>
              </button>
            </div>

          </div>

        </div>

        {/* Right AI Intelligence Panel */}
        <aside className="w-80 border-l border-slate-200 bg-slate-50 p-6 hidden lg:flex flex-col gap-6 overflow-y-auto">
          
          {/* AI Intelligence Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <BrainCircuit className="h-4 w-4 text-indigo-600" />
                <span>AI Intelligence</span>
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Live</span>
            </div>

            {/* Sentiment Pill */}
            <div className="space-y-1.5">
              <span className="text-[11px] text-slate-500 font-medium">Emotional Tone</span>
              <div>
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-bold border ${sentimentStyle.bg} ${sentimentStyle.border}`}>
                  <Smile className="h-3 w-3" />
                  <span>{entry.sentiment}</span>
                </span>
              </div>
            </div>

            {/* Dynamic Tags */}
            <div className="space-y-1.5">
              <span className="text-[11px] text-slate-500 font-medium">Extracted Themes</span>
              <div className="flex flex-wrap gap-1.5">
                {entry.tags.length === 0 ? (
                  <span className="text-[11px] text-slate-400 italic">Themes detected automatically...</span>
                ) : (
                  entry.tags.map((t, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 bg-slate-100 text-slate-700 border border-slate-200 rounded text-[11px] font-medium"
                    >
                      #{t}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Mood Trend & Metrics Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <TrendingUp className="h-4 w-4 text-emerald-600" />
                <span>Session Metrics</span>
              </span>
              <span className="text-xs font-bold text-slate-700">{entry.moodScore || 7}/10</span>
            </div>

            {/* Mood Score Bar */}
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div
                className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${((entry.moodScore || 7) / 10) * 100}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-center">
              <div className="p-2 bg-slate-50 rounded-lg">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Turns</span>
                <span className="text-sm font-bold text-slate-800">{entry.chatTurns.length}</span>
              </div>
              <div className="p-2 bg-slate-50 rounded-lg">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Words</span>
                <span className="text-sm font-bold text-slate-800">{entry.wordCount}</span>
              </div>
            </div>
          </div>

          {/* Growth Insight Dark Card */}
          <div className="p-5 bg-indigo-900 rounded-2xl text-white space-y-2.5 shadow-sm mt-auto">
            <div className="flex items-center gap-1.5 text-indigo-300">
              <Lightbulb className="h-4 w-4 text-amber-300" />
              <span className="text-[10px] font-bold uppercase tracking-widest">Growth Insight</span>
            </div>
            <p className="text-xs text-indigo-100 leading-relaxed italic">
              "{primaryGrowthInsight}"
            </p>
          </div>

        </aside>

      </div>

    </div>
  );
};
