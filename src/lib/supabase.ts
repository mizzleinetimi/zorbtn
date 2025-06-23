import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Database types
export interface User {
  id: string;
  email: string;
  full_name?: string;
  preferences: {
    audio_storage: boolean;
    language: string;
    theme: string;
  };
  created_at: string;
  updated_at: string;
}

export interface Deck {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  topic?: string;
  total_cards: number;
  created_at: string;
  updated_at: string;
}

export interface Card {
  id: string;
  deck_id: string;
  question: string;
  answer: string;
  card_order: number;
  created_at: string;
}

export interface Review {
  id: string;
  card_id: string;
  user_id: string;
  grade: number; // 0=wrong, 1=almost, 2=correct
  interval_days: number;
  ease_factor: number;
  repetitions: number;
  next_due: string;
  transcript?: string;
  feedback?: string;
  reviewed_at: string;
}

export interface AnswerAudio {
  id: string;
  review_id: string;
  storage_path: string;
  transcript?: string;
  created_at: string;
}