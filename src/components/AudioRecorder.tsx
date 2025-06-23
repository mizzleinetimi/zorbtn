import React, { useState, useRef } from 'react';
import { Mic, MicOff, Square } from 'lucide-react';
import { Button } from './ui/Button';
import { AudioRecorder as AudioRecorderClass } from '../lib/audio';

interface AudioRecorderProps {
  onRecordingComplete: (audioBlob: Blob) => void;
  onRecordingStart?: () => void;
  onRecordingStop?: () => void;
  disabled?: boolean;
}

export const AudioRecorder: React.FC<AudioRecorderProps> = ({
  onRecordingComplete,
  onRecordingStart,
  onRecordingStop,
  disabled = false
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [error, setError] = useState<string | null>(null);
  
  const recorderRef = useRef<AudioRecorderClass | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const startRecording = async () => {
    try {
      setError(null);
      
      if (!recorderRef.current) {
        recorderRef.current = new AudioRecorderClass();
      }

      await recorderRef.current.startRecording();
      setIsRecording(true);
      setRecordingTime(0);
      
      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);

      onRecordingStart?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start recording');
    }
  };

  const stopRecording = async () => {
    try {
      if (!recorderRef.current) return;

      const recording = await recorderRef.current.stopRecording();
      setIsRecording(false);
      
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      onRecordingComplete(recording.blob);
      onRecordingStop?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to stop recording');
    }
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col items-center space-y-4">
      {error && (
        <div className="text-red-400 text-sm text-center bg-red-900/20 border border-red-900/30 rounded-lg p-3">
          {error}
        </div>
      )}

      <div className="flex items-center space-x-4">
        {!isRecording ? (
          <Button
            onClick={startRecording}
            disabled={disabled}
            variant="secondary"
            size="xl"
            className="relative"
            neonGlow
          >
            <Mic className="w-6 h-6" />
            <span className="ml-2">Start Recording</span>
          </Button>
        ) : (
          <Button
            onClick={stopRecording}
            variant="primary"
            size="xl"
            className="relative animate-pulse"
            neonGlow
          >
            <Square className="w-6 h-6" />
            <span className="ml-2">Stop Recording</span>
          </Button>
        )}
      </div>

      {isRecording && (
        <div className="flex items-center space-x-2 text-[#00FFE5]">
          <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
          <span className="font-mono text-lg">{formatTime(recordingTime)}</span>
        </div>
      )}

      {/* Visual Indicator */}
      {isRecording && (
        <div className="flex items-center space-x-1">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className={`w-1 bg-[#00FFE5] rounded-full animate-pulse`}
              style={{
                height: `${20 + Math.random() * 20}px`,
                animationDelay: `${i * 0.1}s`,
                animationDuration: '0.5s'
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};