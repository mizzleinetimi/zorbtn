// API utility functions for ElevenLabs and Gemini integration

const ELEVENLABS_API_KEY = import.meta.env.VITE_ELEVENLABS_API_KEY;
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

export interface TranscriptionResult {
  text: string;
  confidence?: number;
  language_code?: string;
  words?: Array<{
    text: string;
    start: number;
    end: number;
    type: string;
  }>;
}

export interface GradingResult {
  grade: number; // 0=wrong, 1=almost, 2=correct
  feedback: string;
  confidence: number;
}

export interface DeckGenerationResult {
  cards: Array<{
    question: string;
    answer: string;
  }>;
}

export async function transcribeAudio(audioBlob: Blob): Promise<TranscriptionResult> {
  if (!ELEVENLABS_API_KEY) {
    console.warn('ElevenLabs API key not configured, using fallback');
    return {
      text: "This is a test transcription since the API key is not configured.",
      confidence: 0.5
    };
  }

  try {
    const formData = new FormData();
    // Convert Blob to File object with proper MIME type
    const audioFile = new File([audioBlob], 'recording.webm', { 
      type: audioBlob.type || 'audio/webm' 
    });
    formData.append('file', audioFile);
    formData.append('model_id', 'scribe_v2');

    console.log('Sending transcription request to ElevenLabs Scribe v2...');
    
    const response = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
      method: 'POST',
      headers: {
        'xi-api-key': ELEVENLABS_API_KEY,
      },
      body: formData
    });

    console.log('ElevenLabs response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('ElevenLabs API error:', response.status, errorText);
      
      // Provide fallback transcription for common errors
      return {
        text: "Unable to transcribe audio. Please try speaking more clearly.",
        confidence: 0.3
      };
    }

    const result = await response.json();
    console.log('ElevenLabs Scribe v2 transcription result:', result);
    
    return {
      text: result.text || 'No transcription available',
      confidence: result.language_probability || 0.8,
      language_code: result.language_code,
      words: result.words?.filter((w: any) => w.type === 'word')
    };
  } catch (error) {
    console.error('Transcription error:', error);
    
    // Always provide a fallback response instead of throwing
    return {
      text: "Audio transcription temporarily unavailable. Please try again.",
      confidence: 0.3
    };
  }
}

export async function gradeAnswer(
  question: string,
  correctAnswer: string,
  userAnswer: string
): Promise<GradingResult> {
  if (!GEMINI_API_KEY) {
    console.warn('Gemini API key not configured, using fallback grading');
    
    // Simple fallback grading logic
    const userLower = userAnswer.toLowerCase().trim();
    const correctLower = correctAnswer.toLowerCase().trim();
    
    if (userLower === correctLower) {
      return {
        grade: 2,
        feedback: "Perfect match! Great job.",
        confidence: 0.9
      };
    } else if (userLower.includes(correctLower) || correctLower.includes(userLower)) {
      return {
        grade: 1,
        feedback: "Close! Your answer contains key elements but could be more complete.",
        confidence: 0.7
      };
    } else {
      return {
        grade: 0,
        feedback: "Not quite right. Review the correct answer and try again.",
        confidence: 0.8
      };
    }
  }

  try {
    const prompt = `
You are an AI tutor grading flashcard answers. Grade the user's spoken answer against the correct answer.

Question: "${question}"
Correct Answer: "${correctAnswer}"
User's Answer: "${userAnswer}"

Grading criteria:
- Grade 2 (Correct): Answer is accurate and complete, minor wording differences OK
- Grade 1 (Almost): Answer shows understanding but missing key details or partially correct
- Grade 0 (Wrong): Answer is incorrect, missing, or shows fundamental misunderstanding

Consider:
- Synonyms and alternative phrasings as correct
- Partial answers that demonstrate understanding
- Context and intent behind the answer
- Minor pronunciation or transcription errors

Respond with valid JSON only:
{
  "grade": <0, 1, or 2>,
  "feedback": "<encouraging feedback explaining the grade and how to improve>",
  "confidence": <0.0 to 1.0>
}
`;

    console.log('Sending grading request to Gemini...');

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 300
        }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Gemini API error:', response.status, errorText);
      throw new Error(`Answer grading failed: ${response.status}`);
    }

    const result = await response.json();
    const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!text) {
      throw new Error('No response from Gemini API');
    }

    // Extract JSON from the response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid response format from Gemini API');
    }

    const grading = JSON.parse(jsonMatch[0]);
    
    // Validate the response
    if (typeof grading.grade !== 'number' || grading.grade < 0 || grading.grade > 2) {
      throw new Error('Invalid grade in API response');
    }

    return {
      grade: grading.grade,
      feedback: grading.feedback || 'No feedback provided',
      confidence: grading.confidence || 0.8
    };
  } catch (error) {
    console.error('Grading error:', error);
    
    // Fallback grading for development/testing
    const userLower = userAnswer.toLowerCase().trim();
    const correctLower = correctAnswer.toLowerCase().trim();
    
    if (userLower === correctLower) {
      return {
        grade: 2,
        feedback: "Perfect match! Great job.",
        confidence: 0.9
      };
    } else if (userLower.includes(correctLower) || correctLower.includes(userLower)) {
      return {
        grade: 1,
        feedback: "Close! Your answer contains key elements but could be more complete.",
        confidence: 0.7
      };
    } else {
      return {
        grade: 0,
        feedback: "Not quite right. Review the correct answer and try again.",
        confidence: 0.8
      };
    }
  }
}

export async function generateDeck(topic: string, cardCount: number = 15): Promise<DeckGenerationResult> {
  if (!GEMINI_API_KEY) {
    console.warn('Gemini API key not configured, using sample deck');
    
    // Return sample cards based on topic
    const sampleCards = [
      {
        question: `What is the main concept of ${topic}?`,
        answer: `The main concept involves understanding the fundamental principles of ${topic}.`
      },
      {
        question: `Why is ${topic} important?`,
        answer: `${topic} is important because it helps us understand key relationships and applications.`
      },
      {
        question: `What are the key components of ${topic}?`,
        answer: `The key components include various elements that work together in ${topic}.`
      },
      {
        question: `How does ${topic} work?`,
        answer: `${topic} works through a systematic process involving multiple steps and interactions.`
      },
      {
        question: `What are common examples of ${topic}?`,
        answer: `Common examples of ${topic} include various real-world applications and use cases.`
      }
    ];

    return { cards: sampleCards };
  }

  try {
    const prompt = `
Generate ${cardCount} flashcards for the topic: "${topic}"

Requirements:
- Questions should be clear and specific
- Answers should be concise (≤30 words each)
- Cover key concepts, facts, and relationships
- Progressive difficulty from basic to advanced
- Suitable for voice-based answers
- Include a mix of factual, conceptual, and application questions

Respond with valid JSON only:
{
  "cards": [
    {
      "question": "Question text",
      "answer": "Answer text"
    }
  ]
}
`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 3000
        }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Gemini API error:', response.status, errorText);
      throw new Error(`Deck generation failed: ${response.status}`);
    }

    const result = await response.json();
    const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!text) {
      throw new Error('No response from Gemini API');
    }

    // Extract JSON from the response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid response format from Gemini API');
    }

    const generated = JSON.parse(jsonMatch[0]);
    
    if (!generated.cards || !Array.isArray(generated.cards)) {
      throw new Error('Invalid cards format in API response');
    }

    return {
      cards: generated.cards.filter(card => 
        card.question && card.answer && 
        typeof card.question === 'string' && 
        typeof card.answer === 'string'
      )
    };
  } catch (error) {
    console.error('Deck generation error:', error);
    
    // Return sample cards based on topic
    const sampleCards = [
      {
        question: `What is the main concept of ${topic}?`,
        answer: `The main concept involves understanding the fundamental principles of ${topic}.`
      },
      {
        question: `Why is ${topic} important?`,
        answer: `${topic} is important because it helps us understand key relationships and applications.`
      },
      {
        question: `What are the key components of ${topic}?`,
        answer: `The key components include various elements that work together in ${topic}.`
      }
    ];

    return { cards: sampleCards };
  }
}