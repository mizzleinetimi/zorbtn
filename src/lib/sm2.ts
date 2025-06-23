// SM-2 Spaced Repetition Algorithm Implementation

export interface SM2Result {
  interval: number;
  easeFactor: number;
  repetitions: number;
  nextDue: Date;
}

export interface ReviewData {
  id: string;
  card_id: string;
  user_id: string;
  grade: number;
  interval_days: number;
  ease_factor: number;
  repetitions: number;
  next_due: string;
  reviewed_at: string;
}

/**
 * Calculate next review parameters using SM-2 algorithm
 * @param grade - 0: wrong, 1: almost correct, 2: correct
 * @param repetitions - number of consecutive correct answers
 * @param easeFactor - current ease factor (≥1.3)
 * @param interval - current interval in days
 */
export function calculateSM2(
  grade: number,
  repetitions: number,
  easeFactor: number,
  interval: number
): SM2Result {
  let newEaseFactor = easeFactor;
  let newRepetitions = repetitions;
  let newInterval = interval;

  // Update ease factor based on grade
  if (grade >= 1) { // Almost correct or correct
    newEaseFactor = Math.max(1.3, easeFactor + (0.1 - (2 - grade) * (0.08 + (2 - grade) * 0.02)));
  } else { // Wrong answer
    newEaseFactor = Math.max(1.3, easeFactor - 0.2);
  }

  // Calculate repetitions and interval
  if (grade >= 2) { // Correct answer
    if (newRepetitions === 0) {
      newInterval = 1;
    } else if (newRepetitions === 1) {
      newInterval = 6;
    } else {
      newInterval = Math.round(interval * newEaseFactor);
    }
    newRepetitions += 1;
  } else { // Wrong or almost correct
    newRepetitions = 0;
    newInterval = 1;
  }

  // Calculate next due date
  const nextDue = new Date();
  nextDue.setDate(nextDue.getDate() + newInterval);

  return {
    interval: newInterval,
    easeFactor: newEaseFactor,
    repetitions: newRepetitions,
    nextDue
  };
}

/**
 * Get cards due for review for a specific deck
 */
export function getCardsDueForDeck(reviews: ReviewData[], deckId: string): string[] {
  const now = new Date();
  
  // Find the latest review for each card in the deck
  const cardReviews = new Map<string, ReviewData>();
  
  reviews.forEach(review => {
    const existing = cardReviews.get(review.card_id);
    if (!existing || new Date(review.reviewed_at) > new Date(existing.reviewed_at)) {
      cardReviews.set(review.card_id, review);
    }
  });

  // Filter cards that are due for review
  const dueCardIds: string[] = [];
  cardReviews.forEach((review, cardId) => {
    if (new Date(review.next_due) <= now) {
      dueCardIds.push(cardId);
    }
  });

  return dueCardIds;
}

/**
 * Get the next card due for review from a list of card IDs
 */
export function getNextDueCard(reviews: ReviewData[], cardIds: string[]): string | null {
  if (cardIds.length === 0) return null;

  const now = new Date();
  
  // Get latest review for each card
  const cardReviews = new Map<string, ReviewData>();
  reviews.forEach(review => {
    if (cardIds.includes(review.card_id)) {
      const existing = cardReviews.get(review.card_id);
      if (!existing || new Date(review.reviewed_at) > new Date(existing.reviewed_at)) {
        cardReviews.set(review.card_id, review);
      }
    }
  });

  // Find cards due for review, sorted by due date
  const dueCards = Array.from(cardReviews.entries())
    .filter(([_, review]) => new Date(review.next_due) <= now)
    .sort(([_, a], [__, b]) => new Date(a.next_due).getTime() - new Date(b.next_due).getTime());

  return dueCards.length > 0 ? dueCards[0][0] : null;
}

/**
 * Get cards due today
 */
export function getCardsDueToday(reviews: ReviewData[]): number {
  const today = new Date();
  today.setHours(23, 59, 59, 999); // End of day

  const cardReviews = new Map<string, ReviewData>();
  reviews.forEach(review => {
    const existing = cardReviews.get(review.card_id);
    if (!existing || new Date(review.reviewed_at) > new Date(existing.reviewed_at)) {
      cardReviews.set(review.card_id, review);
    }
  });

  return Array.from(cardReviews.values()).filter(review => 
    new Date(review.next_due) <= today
  ).length;
}

/**
 * Get cards due tomorrow
 */
export function getCardsDueTomorrow(reviews: ReviewData[]): number {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(23, 59, 59, 999);

  const today = new Date();
  today.setHours(23, 59, 59, 999);

  const cardReviews = new Map<string, ReviewData>();
  reviews.forEach(review => {
    const existing = cardReviews.get(review.card_id);
    if (!existing || new Date(review.reviewed_at) > new Date(existing.reviewed_at)) {
      cardReviews.set(review.card_id, review);
    }
  });

  return Array.from(cardReviews.values()).filter(review => {
    const dueDate = new Date(review.next_due);
    return dueDate > today && dueDate <= tomorrow;
  }).length;
}

/**
 * Initialize review record for a new card
 */
export function initializeCardReview(cardId: string, userId: string): Omit<ReviewData, 'id' | 'reviewed_at'> {
  return {
    card_id: cardId,
    user_id: userId,
    grade: 0,
    interval_days: 1,
    ease_factor: 2.5,
    repetitions: 0,
    next_due: new Date().toISOString() // Due immediately for first review
  };
}