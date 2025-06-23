import React, { useState } from 'react';
import { Plus, Sparkles, Edit3, Trash2, ArrowLeft } from 'lucide-react';
import { Button } from './ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { generateDeck } from '../lib/api';
import { supabase } from '../lib/supabase';
import { initializeCardReview } from '../lib/sm2';
import { useNavigate } from 'react-router-dom';

interface CreateDeckProps {
  onDeckCreated?: (deckId: string) => void;
}

interface GeneratedCard {
  question: string;
  answer: string;
  editing?: boolean;
}

export const CreateDeck: React.FC<CreateDeckProps> = ({ onDeckCreated }) => {
  const navigate = useNavigate();
  const [step, setStep] = useState<'input' | 'preview' | 'saving'>('input');
  const [topic, setTopic] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [cards, setCards] = useState<GeneratedCard[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!topic.trim()) return;

    setIsGenerating(true);
    setError(null);

    try {
      const result = await generateDeck(topic, 12);
      
      if (result.cards.length === 0) {
        throw new Error('No cards were generated. Please try a different topic.');
      }

      setCards(result.cards);
      setTitle(title || `${topic} Flashcards`);
      setStep('preview');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate deck');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleEditCard = (index: number) => {
    setCards(prev => prev.map((card, i) => 
      i === index ? { ...card, editing: true } : card
    ));
  };

  const handleSaveCard = (index: number, question: string, answer: string) => {
    if (!question.trim() || !answer.trim()) return;
    
    setCards(prev => prev.map((card, i) => 
      i === index ? { question: question.trim(), answer: answer.trim(), editing: false } : card
    ));
  };

  const handleDeleteCard = (index: number) => {
    setCards(prev => prev.filter((_, i) => i !== index));
  };

  const handleAddCard = () => {
    setCards(prev => [...prev, { question: '', answer: '', editing: true }]);
  };

  const handleSaveDeck = async () => {
    if (!title.trim() || cards.length === 0) return;

    setStep('saving');
    setError(null);

    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('Not authenticated');

      // Create deck
      const { data: deck, error: deckError } = await supabase
        .from('decks')
        .insert({
          user_id: user.user.id,
          title: title.trim(),
          description: description.trim() || null,
          topic: topic.trim(),
          total_cards: cards.length
        })
        .select()
        .single();

      if (deckError) throw deckError;

      // Create cards
      const cardsToInsert = cards.map((card, index) => ({
        deck_id: deck.id,
        question: card.question.trim(),
        answer: card.answer.trim(),
        card_order: index
      }));

      const { data: createdCards, error: cardsError } = await supabase
        .from('cards')
        .insert(cardsToInsert)
        .select();

      if (cardsError) throw cardsError;

      // Create initial review records for each card
      if (createdCards) {
        const reviewsToInsert = createdCards.map((card) => ({
          ...initializeCardReview(card.id, user.user.id),
          reviewed_at: new Date().toISOString()
        }));

        const { error: reviewsError } = await supabase
          .from('reviews')
          .insert(reviewsToInsert);

        if (reviewsError) {
          console.error('Error creating initial reviews:', reviewsError);
          // Don't fail the deck creation if reviews fail
        }
      }

      // Navigate to the new deck or call callback
      if (onDeckCreated) {
        onDeckCreated(deck.id);
      } else {
        navigate(`/app/study/${deck.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save deck');
      setStep('preview');
    }
  };

  if (step === 'saving') {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <Card>
          <CardContent className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#00FFE5] mx-auto mb-4"></div>
            <h2 className="text-xl font-semibold text-white mb-2">Creating Your Deck</h2>
            <p className="text-gray-300">This may take a moment...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (step === 'preview') {
    return (
      <div className="max-w-4xl mx-auto p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <Button
            onClick={() => setStep('input')}
            variant="ghost"
            icon={ArrowLeft}
          >
            Back to Topic
          </Button>
          <div className="text-sm text-gray-400">
            {cards.length} cards ready
          </div>
        </div>

        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white mb-2">Preview Your Deck</h1>
          <p className="text-gray-300">Review and edit your cards before saving</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-900/20 border border-red-900/30 rounded-lg text-red-400">
            {error}
          </div>
        )}

        {/* Deck Info */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Deck Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#00FFE5] focus:border-transparent"
                placeholder="Enter deck title"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Description (optional)</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#00FFE5] focus:border-transparent"
                rows={3}
                placeholder="Enter deck description"
              />
            </div>
          </CardContent>
        </Card>

        {/* Cards */}
        <div className="space-y-4 mb-6">
          {cards.map((card, index) => (
            <CardEditor
              key={index}
              card={card}
              index={index}
              onSave={handleSaveCard}
              onEdit={handleEditCard}
              onDelete={handleDeleteCard}
            />
          ))}
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between">
          <Button
            onClick={handleAddCard}
            variant="outline"
            icon={Plus}
          >
            Add Card
          </Button>

          <div className="flex gap-4">
            <Button
              onClick={() => setStep('input')}
              variant="ghost"
            >
              Back
            </Button>
            <Button
              onClick={handleSaveDeck}
              disabled={!title.trim() || cards.length === 0}
              variant="primary"
              neonGlow
            >
              Save Deck ({cards.length} cards)
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <Button
          onClick={() => navigate('/app')}
          variant="ghost"
          icon={ArrowLeft}
        >
          Back to Home
        </Button>
      </div>

      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-white mb-4">
          Create New Deck
        </h1>
        <p className="text-gray-300 text-lg">
          Let AI generate flashcards from any topic
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-900/20 border border-red-900/30 rounded-lg text-red-400">
          {error}
        </div>
      )}

      <Card neonBorder>
        <CardContent className="p-8">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Deck Title (optional)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#00FFE5] focus:border-transparent"
                placeholder="e.g., Spanish Vocabulary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Topic to Study
              </label>
              <textarea
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#00FFE5] focus:border-transparent"
                rows={4}
                placeholder="e.g., Photosynthesis, World War 2 causes, JavaScript fundamentals, Spanish greetings..."
              />
            </div>

            <Button
              onClick={handleGenerate}
              disabled={!topic.trim() || isGenerating}
              loading={isGenerating}
              variant="primary"
              size="lg"
              icon={Sparkles}
              neonGlow
              className="w-full"
            >
              Generate Flashcards
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

interface CardEditorProps {
  card: GeneratedCard;
  index: number;
  onSave: (index: number, question: string, answer: string) => void;
  onEdit: (index: number) => void;
  onDelete: (index: number) => void;
}

const CardEditor: React.FC<CardEditorProps> = ({
  card,
  index,
  onSave,
  onEdit,
  onDelete
}) => {
  const [question, setQuestion] = useState(card.question);
  const [answer, setAnswer] = useState(card.answer);

  const handleSave = () => {
    if (question.trim() && answer.trim()) {
      onSave(index, question, answer);
    }
  };

  const handleCancel = () => {
    setQuestion(card.question);
    setAnswer(card.answer);
    onSave(index, card.question, card.answer);
  };

  if (card.editing) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Question</label>
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#00FFE5] focus:border-transparent"
                placeholder="Enter question"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Answer</label>
              <textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#00FFE5] focus:border-transparent"
                rows={3}
                placeholder="Enter answer"
              />
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={handleSave} 
                size="sm" 
                variant="primary"
                disabled={!question.trim() || !answer.trim()}
              >
                Save
              </Button>
              <Button onClick={handleCancel} size="sm" variant="ghost">
                Cancel
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex justify-between items-start mb-4">
          <span className="text-sm text-gray-400">Card {index + 1}</span>
          <div className="flex gap-2">
            <Button
              onClick={() => onEdit(index)}
              size="sm"
              variant="ghost"
              className="p-2"
            >
              <Edit3 className="w-4 h-4" />
            </Button>
            <Button
              onClick={() => onDelete(index)}
              size="sm"
              variant="ghost"
              className="p-2 text-red-400 hover:text-red-300"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
        <div className="space-y-3">
          <div>
            <div className="text-sm font-medium text-gray-300 mb-1">Question</div>
            <div className="text-white">{card.question}</div>
          </div>
          <div>
            <div className="text-sm font-medium text-gray-300 mb-1">Answer</div>
            <div className="text-[#00FFE5]">{card.answer}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};