import React from 'react';
import { 
  Brain, 
  Mic, 
  Sparkles, 
  Target, 
  Zap, 
  Globe, 
  CheckCircle,
  ArrowRight,
  Play,
  Star,
  TrendingUp,
  Clock
} from 'lucide-react';
import { Button } from './ui/Button';

interface LandingPageProps {
  onGetStarted: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted }) => {
  const features = [
    {
      icon: Mic,
      title: 'Voice-First Learning',
      description: 'Speak your answers naturally. No typing required. Study hands-free while commuting, exercising, or relaxing.',
      color: 'text-[#00FFE5]',
      bgColor: 'bg-[#00FFE5]/20'
    },
    {
      icon: Sparkles,
      title: 'AI-Powered Grading',
      description: 'Our AI understands context and meaning, not just exact matches. Get intelligent feedback on every answer.',
      color: 'text-[#FF006E]',
      bgColor: 'bg-[#FF006E]/20'
    },
    {
      icon: Brain,
      title: 'Smart Spaced Repetition',
      description: 'The SM-2 algorithm optimizes your review schedule. Study less, remember more.',
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-500/20'
    },
    {
      icon: Zap,
      title: 'Instant Deck Generation',
      description: 'Enter any topic and AI creates comprehensive flashcards in seconds. From quantum physics to Spanish verbs.',
      color: 'text-green-400',
      bgColor: 'bg-green-500/20'
    }
  ];

  const stats = [
    { value: '90+', label: 'Languages Supported', icon: Globe },
    { value: '99%', label: 'Transcription Accuracy', icon: Target },
    { value: '2x', label: 'Faster Learning', icon: TrendingUp },
    { value: '24/7', label: 'Study Anytime', icon: Clock }
  ];

  const testimonials = [
    {
      quote: "Finally, a flashcard app that lets me study while walking my dog. The voice feature is a game-changer!",
      author: "Sarah K.",
      role: "Medical Student"
    },
    {
      quote: "The AI grading actually understands what I mean, not just exact words. It's like having a tutor.",
      author: "Marcus T.",
      role: "Language Learner"
    },
    {
      quote: "I generated a complete deck on machine learning in 30 seconds. Mind blown.",
      author: "Priya R.",
      role: "Software Engineer"
    }
  ];

  return (
    <div className="min-h-screen bg-[#0A0C10] text-white overflow-hidden">
      {/* Animated background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#00FFE5]/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#FF006E]/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-yellow-500/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      {/* Navigation */}
      <nav className="relative z-10 border-b border-gray-800/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <Brain className="w-8 h-8 text-[#00FFE5]" />
              <span className="text-xl font-bold bg-gradient-to-r from-[#00FFE5] to-[#FF006E] bg-clip-text text-transparent">
                Zorbtion
              </span>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="ghost" onClick={onGetStarted}>
                Sign In
              </Button>
              <Button variant="primary" onClick={onGetStarted} neonGlow>
                Get Started Free
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative z-10 pt-20 pb-32 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center space-x-2 bg-gray-800/50 border border-gray-700 rounded-full px-4 py-2 mb-8">
            <Sparkles className="w-4 h-4 text-[#00FFE5]" />
            <span className="text-sm text-gray-300">Powered by ElevenLabs & Gemini AI</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
            <span className="text-white">Learn Faster with</span>
            <br />
            <span className="bg-gradient-to-r from-[#00FFE5] via-[#FF006E] to-yellow-400 bg-clip-text text-transparent">
              Voice-Powered Flashcards
            </span>
          </h1>
          
          <p className="text-xl md:text-2xl text-gray-300 max-w-3xl mx-auto mb-12 leading-relaxed">
            Speak your answers, get instant AI feedback, and master any subject with 
            scientifically-proven spaced repetition. No typing. No friction. Just learning.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Button 
              variant="primary" 
              size="xl" 
              onClick={onGetStarted}
              neonGlow
              icon={ArrowRight}
              className="text-lg px-8"
            >
              Start Learning Free
            </Button>
            <Button 
              variant="outline" 
              size="xl"
              icon={Play}
              className="text-lg px-8"
            >
              Watch Demo
            </Button>
          </div>

          {/* Hero Visual */}
          <div className="relative max-w-4xl mx-auto">
            <div className="absolute inset-0 bg-gradient-to-r from-[#00FFE5]/20 via-[#FF006E]/20 to-yellow-500/20 rounded-2xl blur-xl"></div>
            <div className="relative bg-gray-900/80 border border-gray-700 rounded-2xl p-8 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                </div>
                <span className="text-sm text-gray-400">Study Session</span>
              </div>
              
              <div className="text-center py-8">
                <p className="text-gray-400 text-sm mb-4">Question</p>
                <h3 className="text-2xl font-semibold text-white mb-8">
                  What is the powerhouse of the cell?
                </h3>
                
                <div className="flex items-center justify-center space-x-2 mb-6">
                  <div className="w-16 h-16 bg-[#FF006E]/20 rounded-full flex items-center justify-center animate-pulse">
                    <Mic className="w-8 h-8 text-[#FF006E]" />
                  </div>
                </div>
                
                <p className="text-[#00FFE5] text-lg italic mb-4">"The mitochondria"</p>
                
                <div className="inline-flex items-center space-x-2 bg-green-500/20 border border-green-500/30 rounded-full px-4 py-2">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                  <span className="text-green-400 font-medium">Correct! Great job.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="relative z-10 py-16 border-y border-gray-800/50 bg-gray-900/30">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <stat.icon className="w-8 h-8 text-[#00FFE5] mx-auto mb-3" />
                <div className="text-3xl md:text-4xl font-bold text-white mb-1">{stat.value}</div>
                <div className="text-gray-400 text-sm">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* Features Section */}
      <section className="relative z-10 py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Why Zorbtion?
            </h2>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto">
              We've reimagined flashcards for the modern learner. Here's what makes us different.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {features.map((feature, index) => (
              <div 
                key={index}
                className="group relative bg-gray-800/50 border border-gray-700/50 rounded-2xl p-8 hover:border-gray-600 transition-all duration-300 hover:shadow-[0_0_30px_rgba(0,255,229,0.1)]"
              >
                <div className={`inline-flex p-3 rounded-xl ${feature.bgColor} mb-6`}>
                  <feature.icon className={`w-8 h-8 ${feature.color}`} />
                </div>
                <h3 className="text-2xl font-semibold text-white mb-3">{feature.title}</h3>
                <p className="text-gray-300 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="relative z-10 py-24 px-4 bg-gray-900/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
              How It Works
            </h2>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto">
              Get started in seconds. No complex setup required.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Create or Generate',
                description: 'Enter any topic and let AI generate flashcards, or create your own custom decks.',
                color: 'from-[#00FFE5] to-cyan-400'
              },
              {
                step: '02',
                title: 'Speak Your Answers',
                description: 'When studying, simply speak your answer. Our AI transcribes and understands you.',
                color: 'from-[#FF006E] to-pink-400'
              },
              {
                step: '03',
                title: 'Get Smarter Daily',
                description: 'Spaced repetition schedules reviews at optimal times. Watch your knowledge grow.',
                color: 'from-yellow-400 to-orange-400'
              }
            ].map((item, index) => (
              <div key={index} className="relative">
                <div className={`text-8xl font-bold bg-gradient-to-r ${item.color} bg-clip-text text-transparent opacity-20 absolute -top-4 -left-2`}>
                  {item.step}
                </div>
                <div className="relative pt-12">
                  <h3 className="text-2xl font-semibold text-white mb-3">{item.title}</h3>
                  <p className="text-gray-300 leading-relaxed">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="relative z-10 py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Loved by Learners
            </h2>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto">
              Join thousands who've transformed their study habits.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <div 
                key={index}
                className="bg-gray-800/50 border border-gray-700/50 rounded-2xl p-8"
              >
                <div className="flex items-center space-x-1 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <p className="text-gray-300 text-lg mb-6 italic">"{testimonial.quote}"</p>
                <div>
                  <p className="text-white font-semibold">{testimonial.author}</p>
                  <p className="text-gray-400 text-sm">{testimonial.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative z-10 py-24 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-[#00FFE5]/20 via-[#FF006E]/20 to-yellow-500/20 rounded-3xl blur-xl"></div>
            <div className="relative bg-gray-900/80 border border-gray-700 rounded-3xl p-12 text-center backdrop-blur-sm">
              <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
                Ready to Learn Smarter?
              </h2>
              <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
                Join Zorbtion today and experience the future of flashcard learning. 
                It's free to get started.
              </p>
              <Button 
                variant="primary" 
                size="xl" 
                onClick={onGetStarted}
                neonGlow
                icon={ArrowRight}
                className="text-lg px-12"
              >
                Get Started Free
              </Button>
              <p className="text-gray-400 text-sm mt-4">No credit card required</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-gray-800/50 py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="flex items-center space-x-2 mb-4 md:mb-0">
              <Brain className="w-6 h-6 text-[#00FFE5]" />
              <span className="text-lg font-bold bg-gradient-to-r from-[#00FFE5] to-[#FF006E] bg-clip-text text-transparent">
                Zorbtion
              </span>
            </div>
            <p className="text-gray-400 text-sm">
              © 2025 Zorbtion. Learn smarter, not harder.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
