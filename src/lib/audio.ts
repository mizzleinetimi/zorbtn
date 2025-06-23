// Audio recording utilities

export interface AudioRecording {
  blob: Blob;
  duration: number;
  url: string;
}

export class AudioRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private startTime: number = 0;

  async initialize(): Promise<void> {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100
        } 
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          throw new Error('Microphone access denied. Please allow microphone access to use voice features.');
        } else if (error.name === 'NotFoundError') {
          throw new Error('No microphone found. Please connect a microphone and try again.');
        } else if (error.name === 'NotReadableError') {
          throw new Error('Microphone is being used by another application. Please close other apps and try again.');
        }
      }
      throw new Error('Failed to access microphone. Please check your microphone settings.');
    }
  }

  async startRecording(): Promise<void> {
    if (!this.stream) {
      await this.initialize();
    }

    if (!this.stream) {
      throw new Error('Failed to initialize audio stream');
    }

    this.chunks = [];
    
    // Use the best available audio format
    let mimeType = 'audio/webm;codecs=opus';
    if (!MediaRecorder.isTypeSupported(mimeType)) {
      mimeType = 'audio/webm';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'audio/mp4';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = ''; // Let browser choose
        }
      }
    }

    this.mediaRecorder = new MediaRecorder(this.stream, {
      mimeType: mimeType || undefined
    });

    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        this.chunks.push(event.data);
      }
    };

    this.mediaRecorder.onerror = (event) => {
      console.error('MediaRecorder error:', event);
      throw new Error('Recording failed. Please try again.');
    };

    this.startTime = Date.now();
    this.mediaRecorder.start(100); // Collect data every 100ms
  }

  async stopRecording(): Promise<AudioRecording> {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        reject(new Error('No active recording'));
        return;
      }

      this.mediaRecorder.onstop = () => {
        try {
          const duration = Date.now() - this.startTime;
          const mimeType = this.mediaRecorder?.mimeType || 'audio/webm';
          const blob = new Blob(this.chunks, { type: mimeType });
          const url = URL.createObjectURL(blob);

          resolve({
            blob,
            duration,
            url
          });
        } catch (error) {
          reject(new Error('Failed to process recording'));
        }
      };

      this.mediaRecorder.stop();
    });
  }

  isRecording(): boolean {
    return this.mediaRecorder?.state === 'recording';
  }

  cleanup(): void {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    this.mediaRecorder = null;
    this.chunks = [];
  }
}

// Convert blob to WAV format for better API compatibility
export async function convertToWav(blob: Blob): Promise<Blob> {
  // For production, you might want to use a library like lamejs for proper conversion
  // For now, we'll return the original blob as most APIs accept WebM
  return blob;
}

// Audio playback utility
export class AudioPlayer {
  private audio: HTMLAudioElement | null = null;

  async play(audioUrl: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.audio = new Audio(audioUrl);
      
      this.audio.onended = () => resolve();
      this.audio.onerror = () => reject(new Error('Failed to play audio'));
      
      this.audio.play().catch(reject);
    });
  }

  stop(): void {
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
      this.audio = null;
    }
  }

  isPlaying(): boolean {
    return this.audio ? !this.audio.paused : false;
  }
}