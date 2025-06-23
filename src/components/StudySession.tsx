import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle, AlertCircle, Volume2, ArrowLeft, RotateCcw } from 'lucide-react';
import { AudioRecorder } from './AudioRecorder';
import { Button } from './ui/Button';
import { Card, CardContent } from './ui/Card';
import { Modal } from './ui/Modal';
import { supabase, Card as CardType, Review } from '../lib/supabase';
import { transcribeAudio, gradeAnswer } from '../lib/api';
import { calculateSM2, getNextDueCard, initializeCardReview } from '../lib/sm2';

interface StudySessionProps {
  onSessionComplete?: (stats: SessionStats) => void;
}

interface SessionStats {
  cardsStudied: number;
  correctAnswers: number;
  totalTime: number;
  accuracy: number;
}

interface CardWithReview {
  card: CardType;
  review: Review | null;
}

export const StudySession: React.FC<StudySessionProps> = ({ onSessionComplete }) => {
  const { deckId } = useParams<{ deckId: string }>();
  const navigate = useNavigate();
  
  const [currentCard, setCurrentCard] = useState<CardWithReview | null>(null);
  const [availableCards, setAvailableCards] = useState<CardWithReview[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [gradeResult, setGradeResult] = useState<{ grade: number; feedback: string } | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [sessionStats, setSessionStats] = useState<SessionStats>({
    cardsStudied: 0,
    correctAnswers: 0,
    totalTime: 0,
    accuracy: 0
  });
  const [showSummary, setShowSummary] = useState(false);
  const [sessionStartTime] = useState(Date.now());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (deckId) {
      loadStudySession();
    } else {
      setError('No deck ID provided');
      setLoading(false);
    }
  }, [deckId]);

  const loadStudySession = async () => {
    try {
      console.log('Loading study session for deck:', deckId);
      setLoading(true);
      setError(null);

      const { data: user } = await supabase.auth.getUser();
      if (!user.user) {
        setError('Please sign in to continue');
        setLoading(false);
        return;
      }

      console.log('User authenticated:', user.user.id);

      // Load all cards for this deck
      const { data: cards, error: cardsError } = await supabase
        .from('cards')
        .select('*')
        .eq('deck_id', deckId)
        .order('card_order');

      if (cardsError) {
        console.error('Error loading cards:', cardsError);
        throw cardsError;
      }

      console.log('Loaded cards:', cards?.length || 0);

      if (!cards || cards.length === 0) {
        setError('No cards found in this deck');
        setLoading(false);
        return;
      }

      // Load all reviews for these cards
      const cardIds = cards.map(card => card.id);
      const { data: reviews, error: reviewsError } = await supabase
        .from('reviews')
        .select('*')
        .eq('user_id', user.user.id)
        .in('card_id', cardIds)
        .order('reviewed_at', { ascending: false });

      if (reviewsError) {
        console.error('Error loading reviews:', reviewsError);
        // Don't fail if reviews can't be loaded, just continue without them
      }

      console.log('Loaded reviews:', reviews?.length || 0);

      // Create card-review pairs
      const cardsWithReviews: CardWithReview[] = cards.map(card => {
        // Find the most recent review for this card
        const cardReviews = reviews?.filter(r => r.card_id === card.id) || [];
        const latestReview = cardReviews.length > 0 ? cardReviews[0] : null;
        
        return {
          card,
          review: latestReview
        };
      });

      // Filter cards that are due for review
      const now = new Date();
      const dueCards = cardsWithReviews.filter(({ review }) => {
        if (!review) return true; // New cards are always due
        return new Date(review.next_due) <= now;
      });

      console.log('Due cards:', dueCards.length);

      if (dueCards.length === 0) {
        console.log('No cards due, showing summary');
        setShowSummary(true);
        setLoading(false);
        return;
      }

      setAvailableCards(dueCards);
      setCurrentCard(dueCards[0]);
      setLoading(false);
      
      console.log('Study session loaded successfully');
    } catch (error) {
      console.error('Error loading study session:', error);
      setError('Failed to load study session. Please try again.');
      setLoading(false);
    }
  };

  const loadNextCard = () => {
    const remainingCards = availableCards.filter(cardWithReview => 
      cardWithReview.card.id !== currentCard?.card.id
    );

    if (remainingCards.length === 0) {
      setShowSummary(true);
      return;
    }

    setAvailableCards(remainingCards);
    setCurrentCard(remainingCards[0]);
    setShowResult(false);
    setTranscript('');
    setGradeResult(null);
  };

  const handleRecordingComplete = async (audioBlob: Blob) => {
    if (!currentCard) return;

    console.log('Processing recording for card:', currentCard.card.id);
    setIsProcessing(true);
    setError(null);

    try {
      // Transcribe audio
      console.log('Starting transcription...');
      const transcriptionResult = await transcribeAudio(audioBlob);
      console.log('Transcription result:', transcriptionResult);
      setTranscript(transcriptionResult.text);

      // Grade the answer
      console.log('Starting grading...');
      const gradingResult = await gradeAnswer(
        currentCard.card.question,
        currentCard.card.answer,
        transcriptionResult.text
      );
      console.log('Grading result:', gradingResult);

      setGradeResult(gradingResult);

      // Calculate SM-2 parameters
      const currentReview = currentCard.review;
      const sm2Result = calculateSM2(
        gradingResult.grade,
        currentReview?.repetitions || 0,
        currentReview?.ease_factor || 2.5,
        currentReview?.interval_days || 1
      );

      // Save review to database
      const { data: user } = await supabase.auth.getUser();
      if (user.user) {
        console.log('Saving review to database...');
        const { error: reviewError } = await supabase
          .from('reviews')
          .insert({
            card_id: currentCard.card.id,
            user_id: user.user.id,
            grade: gradingResult.grade,
            interval_days: sm2Result.interval,
            ease_factor: sm2Result.easeFactor,
            repetitions: sm2Result.repetitions,
            next_due: sm2Result.nextDue.toISOString(),
            transcript: transcriptionResult.text,
            feedback: gradingResult.feedback
          });

        if (reviewError) {
          console.error('Error saving review:', reviewError);
          // Don't fail the session if review saving fails
        } else {
          console.log('Review saved successfully');
        }
      }

      // Update session stats
      setSessionStats(prev => {
        const newCardsStudied = prev.cardsStudied + 1;
        const newCorrectAnswers = prev.correctAnswers + (gradingResult.grade >= 2 ? 1 : 0);
        return {
          cardsStudied: newCardsStudied,
          correctAnswers: newCorrectAnswers,
          totalTime: Math.round((Date.now() - sessionStartTime) / 1000),
          accuracy: Math.round((newCorrectAnswers / newCardsStudied) * 100)
        };
      });

      setShowResult(true);
      console.log('Processing complete');
    } catch (error) {
      console.error('Error processing answer:', error);
      setError(error instanceof Error ? error.message : 'Failed to process answer');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleNextCard = () => {
    loadNextCard();
  };

  const handleRetry = () => {
    setShowResult(false);
    setTranscript('');
    setGradeResult(null);
    setError(null);
  };

  const handleEndSession = () => {
    setShowSummary(true);
  };

  const handleSessionComplete = () => {
    onSessionComplete?.(sessionStats);
    navigate('/app');
  };

  const getGradeIcon = (grade: number) => {
    switch (grade) {
      case 2:
        return <CheckCircle className="w-8 h-8 text-green-400" />;
      case 1:
        return <AlertCircle className="w-8 h-8 text-yellow-400" />;
      default:
        return <XCircle className="w-8 h-8 text-red-400" />;
    }
  };

  const getGradeColor = (grade: number) => {
    switch (grade) {
      case 2:
        return 'border-green-400 shadow-[0_0_15px_rgba(34,197,94,0.3)]';
      case 1:
        return 'border-yellow-400 shadow-[0_0_15px_rgba(234,179,8,0.3)]';
      default:
        return 'border-red-400 shadow-[0_0_15px_rgba(239,68,68,0.3)]';
    }
  };

  const getGradeMessage = (grade: number) => {
    switch (grade) {
      case 2:
        return "Excellent! Perfect answer.";
      case 1:
        return "Good! Almost there.";
      default:
        return "Keep practicing!";
    }
  };

  // Show loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#0A0C10]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#00FFE5] mx-auto mb-4"></div>
          <p className="text-gray-300">Loading study session...</p>
          <p className="text-gray-500 text-sm mt-2">Deck ID: {deckId}</p>
        </div>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div className="min-h-screen bg-[#0A0C10] p-4">
        <div className="max-w-2xl mx-auto">
          <Card className="border-red-400">
            <CardContent className="text-center p-8">
              <XCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-white mb-4">Study Session Error</h2>
              <p className="text-gray-300 mb-6">{error}</p>
              <div className="flex gap-4 justify-center">
                <Button
                  onClick={() => navigate('/app')}
                  variant="ghost"
                  icon={ArrowLeft}
                >
                  Back to Home
                </Button>
                <Button
                  onClick={loadStudySession}
                  variant="primary"
                  icon={RotateCcw}
                >
                  Try Again
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Show summary if no cards or session complete
  if (showSummary) {
    return (
      <Modal
        isOpen={true}
        onClose={handleSessionComplete}
        title="Session Complete!"
        size="md"
      >
        <div className="text-center space-y-6">
          <div className="text-6xl">🎉</div>
          
          <div className="grid grid-cols-2 gap-4 text-center">
            <div className="bg-gray-700 rounded-lg p-4">
              <div className="text-2xl font-bold text-[#00FFE5]">{sessionStats.cardsStudied}</div>
              <div className="text-sm text-gray-300">Cards Studied</div>
            </div>
            <div className="bg-gray-700 rounded-lg p-4">
              <div className="text-2xl font-bold text-[#FF006E]">{sessionStats.accuracy}%</div>
              <div className="text-sm text-gray-300">Accuracy</div>
            </div>
          </div>

          <div className="bg-gray-700/50 rounded-lg p-4">
            <div className="text-gray-300 mb-2">
              {sessionStats.cardsStudied > 0 
                ? `Great job! You studied ${sessionStats.cardsStudied} cards with ${sessionStats.accuracy}% accuracy.`
                : 'No cards were due for review. Great job staying on top of your studies!'
              }
            </div>
            <div className="text-sm text-gray-400">
              Session time: {Math.floor(sessionStats.totalTime / 60)}m {sessionStats.totalTime % 60}s
            </div>
          </div>

          <div className="flex gap-4">
            <Button
              onClick={() => navigate('/app/decks')}
              variant="outline"
              className="flex-1"
            >
              View Decks
            </Button>
            <Button
              onClick={handleSessionComplete}
              variant="primary"
              size="lg"
              neonGlow
              className="flex-1"
            >
              Continue
            </Button>
          </div>
        </div>
      </Modal>
    );
  }

  // Show message if no current card (shouldn't happen but safety check)
  if (!currentCard) {
    return (
      <div className="min-h-screen bg-[#0A0C10] p-4">
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardContent className="text-center p-8">
              <h2 className="text-xl font-semibold text-white mb-4">No Cards Available</h2>
              <p className="text-gray-300 mb-6">There are no cards available for study at this time.</p>
              <Button
                onClick={() => navigate('/app')}
                variant="primary"
                icon={ArrowLeft}
              >
                Back to Home
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0C10] p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <Button
            onClick={() => navigate('/app')}
            variant="ghost"
            icon={ArrowLeft}
          >
            End Session
          </Button>
          <Button
            onClick={handleEndSession}
            variant="outline"
            size="sm"
          >
            Finish Early
          </Button>
        </div>

        {/* Progress Header */}
        <div className="text-center mb-8">
          <div className="text-sm text-gray-400 mb-2">
            Card {sessionStats.cardsStudied + 1} of {availableCards.length + sessionStats.cardsStudied} • {sessionStats.accuracy}% Accuracy
          </div>
          <div className="w-full bg-gray-700 rounded-full h-2">
            <div 
              className="bg-gradient-to-r from-[#00FFE5] to-[#FF006E] h-2 rounded-full transition-all duration-300"
              style={{ 
                width: `${((sessionStats.cardsStudied + 1) / (availableCards.length + sessionStats.cardsStudied)) * 100}%` 
              }}
            />
          </div>
        </div>

        {/* Question Card */}
        <Card className="mb-8" neonBorder={!showResult}>
          <CardContent className="text-center p-8">
            <div className="mb-6">
              <Volume2 className="w-8 h-8 text-[#00FFE5] mx-auto mb-4" />
              <h2 className="text-2xl font-semibold text-white mb-4">
                {currentCard.card.question}
              </h2>
            </div>

            {!showResult && !isProcessing && (
              <div className="space-y-4">
                <AudioRecorder
                  onRecordingComplete={handleRecordingComplete}
                  disabled={isProcessing}
                />
                {error && (
                  <div className="text-red-400 text-sm bg-red-900/20 border border-red-900/30 rounded-lg p-3">
                    {error}
                  </div>
                )}
              </div>
            )}

            {isProcessing && (
              <div className="space-y-4">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#00FFE5] mx-auto"></div>
                <p className="text-gray-300">Processing your answer...</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Result Card */}
        {showResult && gradeResult && (
          <Card className={`mb-8 border ${getGradeColor(gradeResult.grade)}`}>
            <CardContent className="text-center p-8">
              <div className="mb-6">
                {getGradeIcon(gradeResult.grade)}
                <h3 className="text-xl font-semibold text-white mt-4">
                  {getGradeMessage(gradeResult.grade)}
                </h3>
              </div>

              <div className="space-y-4 text-left">
                <div>
                  <h4 className="text-lg font-semibold text-white mb-2">Your Answer:</h4>
                  <p className="text-gray-300 italic bg-gray-700/50 p-3 rounded-lg">
                    "{transcript}"
                  </p>
                </div>

                <div>
                  <h4 className="text-lg font-semibold text-white mb-2">Correct Answer:</h4>
                  <p className="text-[#00FFE5] bg-[#00FFE5]/10 p-3 rounded-lg">
                    {currentCard.card.answer}
                  </p>
                </div>

                <div>
                  <h4 className="text-lg font-semibold text-white mb-2">Feedback:</h4>
                  <p className="text-gray-300 bg-gray-700/50 p-3 rounded-lg">
                    {gradeResult.feedback}
                  </p>
                </div>

                <div className="flex gap-4 pt-4">
                  <Button
                    onClick={handleRetry}
                    variant="outline"
                    icon={RotateCcw}
                    className="flex-1"
                  >
                    Try Again
                  </Button>
                  <Button
                    onClick={handleNextCard}
                    variant="primary"
                    size="lg"
                    neonGlow
                    className="flex-1"
                  >
                    Next Card
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};