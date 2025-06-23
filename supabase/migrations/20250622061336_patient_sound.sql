/*
  # Zorbtion Database Schema

  1. New Tables
    - `users` - User profiles and preferences
    - `decks` - Flashcard decks created by users
    - `cards` - Individual flashcards within decks
    - `reviews` - Study session records with SM-2 algorithm data
    - `answer_audio` - Optional audio storage for review sessions

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to access their own data
    - Protect user data with proper row-level security

  3. Features
    - SM-2 spaced repetition algorithm support
    - Audio transcript storage with privacy controls
    - Deck generation metadata and statistics
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  preferences jsonb DEFAULT '{"audio_storage": false, "language": "en", "theme": "dark"}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Decks table
CREATE TABLE IF NOT EXISTS decks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text,
  topic text,
  total_cards integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Cards table
CREATE TABLE IF NOT EXISTS cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deck_id uuid REFERENCES decks(id) ON DELETE CASCADE NOT NULL,
  question text NOT NULL,
  answer text NOT NULL,
  card_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Reviews table (SM-2 algorithm data)
CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id uuid REFERENCES cards(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  grade integer NOT NULL CHECK (grade >= 0 AND grade <= 2), -- 0=wrong, 1=almost, 2=correct
  interval_days integer DEFAULT 1,
  ease_factor decimal(3,2) DEFAULT 2.50,
  repetitions integer DEFAULT 0,
  next_due timestamptz DEFAULT now(),
  transcript text,
  feedback text,
  reviewed_at timestamptz DEFAULT now()
);

-- Answer audio table (optional storage)
CREATE TABLE IF NOT EXISTS answer_audio (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id uuid REFERENCES reviews(id) ON DELETE CASCADE NOT NULL,
  storage_path text NOT NULL,
  transcript text,
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE decks ENABLE ROW LEVEL SECURITY;
ALTER TABLE cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE answer_audio ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users
CREATE POLICY "Users can read own data"
  ON users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own data"
  ON users
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own data"
  ON users
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- RLS Policies for decks
CREATE POLICY "Users can read own decks"
  ON decks
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own decks"
  ON decks
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own decks"
  ON decks
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own decks"
  ON decks
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies for cards
CREATE POLICY "Users can read cards from own decks"
  ON cards
  FOR SELECT
  TO authenticated
  USING (deck_id IN (SELECT id FROM decks WHERE user_id = auth.uid()));

CREATE POLICY "Users can create cards in own decks"
  ON cards
  FOR INSERT
  TO authenticated
  WITH CHECK (deck_id IN (SELECT id FROM decks WHERE user_id = auth.uid()));

CREATE POLICY "Users can update cards in own decks"
  ON cards
  FOR UPDATE
  TO authenticated
  USING (deck_id IN (SELECT id FROM decks WHERE user_id = auth.uid()));

CREATE POLICY "Users can delete cards from own decks"
  ON cards
  FOR DELETE
  TO authenticated
  USING (deck_id IN (SELECT id FROM decks WHERE user_id = auth.uid()));

-- RLS Policies for reviews
CREATE POLICY "Users can read own reviews"
  ON reviews
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own reviews"
  ON reviews
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own reviews"
  ON reviews
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies for answer_audio
CREATE POLICY "Users can read own audio"
  ON answer_audio
  FOR SELECT
  TO authenticated
  USING (review_id IN (SELECT id FROM reviews WHERE user_id = auth.uid()));

CREATE POLICY "Users can create own audio"
  ON answer_audio
  FOR INSERT
  TO authenticated
  WITH CHECK (review_id IN (SELECT id FROM reviews WHERE user_id = auth.uid()));

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_decks_user_id ON decks(user_id);
CREATE INDEX IF NOT EXISTS idx_cards_deck_id ON cards(deck_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_card_id ON reviews(card_id);
CREATE INDEX IF NOT EXISTS idx_reviews_next_due ON reviews(next_due);
CREATE INDEX IF NOT EXISTS idx_answer_audio_review_id ON answer_audio(review_id);

-- Functions for updating timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_decks_updated_at BEFORE UPDATE ON decks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();