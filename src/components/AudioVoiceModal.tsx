import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  Mic, 
  Square, 
  Play, 
  Pause, 
  RotateCcw, 
  Sparkles, 
  Loader2, 
  AlertCircle
} from 'lucide-react';

interface AudioVoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTranscriptionComplete: (transcription: string, audioBase64?: string) => void;
}

export const AudioVoiceModal: React.FC<AudioVoiceModalProps> = ({
  isOpen,
  onClose,
  onTranscriptionComplete,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      resetState();
    }
  }, [isOpen]);

  const resetState = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setIsRecording(false);
    setDuration(0);
    setAudioBlob(null);
    setAudioUrl(null);
    setIsPlaying(false);
    setIsTranscribing(false);
    setErrorMessage(null);
  };

  const startRecording = async () => {
    setErrorMessage(null);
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

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setDuration(0);

      timerRef.current = window.setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Error starting audio recorder:', err);
      setErrorMessage('Microphone access is required to capture voice reflections.');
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

  const togglePlayback = () => {
    if (!audioElementRef.current && audioUrl) {
      audioElementRef.current = new Audio(audioUrl);
      audioElementRef.current.onended = () => setIsPlaying(false);
    }

    if (audioElementRef.current) {
      if (isPlaying) {
        audioElementRef.current.pause();
        setIsPlaying(false);
      } else {
        audioElementRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const handleTranscribeAndSubmit = async () => {
    if (!audioBlob) return;
    setIsTranscribing(true);
    setErrorMessage(null);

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
          }),
        });

        if (!response.ok) {
          throw new Error('Transcription service failed. Please try again.');
        }

        const data = await response.json();
        const transcriptionText = data.transcription || 'Voice reflection recorded.';
        
        onTranscriptionComplete(transcriptionText, base64Audio);
        onClose();
      };
    } catch (err: any) {
      console.error('Transcription submission failed:', err);
      setErrorMessage(err?.message || 'Failed to process audio recording.');
      setIsTranscribing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xl text-slate-900">
        
        {/* Close Button */}
        <button
          id="close-voice-modal-btn"
          onClick={onClose}
          disabled={isTranscribing}
          className="absolute right-5 top-5 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center space-y-1.5 mb-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Mic className="h-6 w-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 tracking-tight">
            Voice Reflection Note
          </h3>
          <p className="text-xs text-slate-500 max-w-xs mx-auto">
            Speak naturally. Gemini will transcribe your voice note with full contextual clarity.
          </p>
        </div>

        {/* Recording Animation & Visualizer */}
        <div className="flex flex-col items-center justify-center py-6">
          <div className="relative flex items-center justify-center">
            {isRecording && (
              <>
                <div className="absolute h-28 w-28 rounded-full bg-rose-500/20 animate-ping" />
                <div className="absolute h-36 w-36 rounded-full bg-rose-500/10 animate-pulse" />
              </>
            )}

            <button
              id="voice-modal-record-btn"
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isTranscribing}
              className={`relative z-10 flex h-20 w-20 items-center justify-center rounded-full shadow-lg transition-all active:scale-95 ${
                isRecording
                  ? 'bg-rose-600 text-white'
                  : 'bg-indigo-600 text-white hover:bg-indigo-500'
              }`}
            >
              {isRecording ? <Square className="h-7 w-7 fill-white" /> : <Mic className="h-7 w-7" />}
            </button>
          </div>

          {/* Timer */}
          <div className="mt-5 font-mono text-2xl font-bold tracking-wider text-slate-800">
            {Math.floor(duration / 60)}:{(duration % 60).toString().padStart(2, '0')}
          </div>
          <span className="text-xs font-medium text-slate-400 mt-1">
            {isRecording ? 'Capturing audio stream...' : audioBlob ? 'Recording captured.' : 'Click to start voice recording'}
          </span>
        </div>

        {/* Audio Preview Controls if recorded */}
        {audioBlob && !isRecording && (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
            <button
              onClick={togglePlayback}
              className="flex items-center space-x-2 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-xs hover:bg-slate-100 border border-slate-200"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-slate-800" />}
              <span>{isPlaying ? 'Pause' : 'Play Preview'}</span>
            </button>

            <button
              onClick={startRecording}
              className="flex items-center space-x-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Re-record</span>
            </button>
          </div>
        )}

        {/* Error message */}
        {errorMessage && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 flex items-center space-x-2">
            <AlertCircle className="h-4 w-4 text-rose-500 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Submit Actions */}
        <div className="mt-6 flex items-center justify-end space-x-3">
          <button
            onClick={onClose}
            disabled={isTranscribing}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>

          <button
            id="voice-modal-transcribe-btn"
            onClick={handleTranscribeAndSubmit}
            disabled={!audioBlob || isRecording || isTranscribing}
            className="flex items-center space-x-2 rounded-lg bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-500 active:scale-95 disabled:opacity-40 transition-all"
          >
            {isTranscribing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Transcribing with Gemini...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Transcribe & Enter Reflection</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};
