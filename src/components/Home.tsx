import React, { useState, useEffect } from 'react';
import { Play, Calendar, TrendingUp, Brain, Clock, Target, Zap, ChevronRight, BookOpen, Award, Plus } from 'lucide-react';
import { Button } from './ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { supabase, Deck, Review } from '../lib/supabase';
import { getCardsDueToday, getCardsDueTomorrow } from '../lib/sm2';
import { useNavigate } from 'react-router-dom';

interface HomeProps {
  onStartStudy?: () => void;
}

interface DashboardStats {
  dueToday: number;
  dueTomorrow: number;
  totalDecks: number;
  studyStreak: number;
  totalCards: number;
  accuracy: number;
  weeklyGoal: number;
  weeklyProgress: number;
}

export const Home: React.FC<HomeProps> = ({ onStartStudy }) => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    dueToday: 0,
    dueTomorrow: 0,
    totalDecks: 0,
    studyStreak: 0,
    totalCards: 0,
    accuracy: 85,
    weeklyGoal: 50,
    weeklyProgress: 32
  });
  const [recentDecks, setRecentDecks] = useState<Deck[]>([]);
  const [deckWithDueCards, setDeckWithDueCards] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    loadDashboardData();
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const loadDashboardData = async () => {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return;

      // Load decks
      const { data: decks } = await supabase
        .from('decks')
        .select('*')
        .eq('user_id', user.user.id)
        .order('updated_at', { ascending: false })
        .limit(4);

      // Load reviews
      const { data: reviews } = await supabase
        .from('reviews')
        .select('*')
        .eq('user_id', user.user.id);

      // Load total cards count
      const { data: cards } = await supabase
        .from('cards')
        .select('id')
        .in('deck_id', decks?.map(d => d.id) || []);

      if (reviews && decks) {
        const dueToday = getCardsDueToday(reviews);
        const dueTomorrow = getCardsDueTomorrow(reviews);
        const accuracy = calculateAccuracy(reviews);

        // Find a deck with due cards for quick study
        let deckWithDue = null;
        if (dueToday > 0 && decks.length > 0) {
          // For simplicity, use the first deck - in production you'd check which deck has due cards
          deckWithDue = decks[0].id;
        }

        setStats({
          dueToday,
          dueTomorrow,
          totalDecks: decks?.length || 0,
          studyStreak: calculateStreak(reviews),
          totalCards: cards?.length || 0,
          accuracy,
          weeklyGoal: 50,
          weeklyProgress: Math.min(32 + dueToday, 50)
        });

        setDeckWithDueCards(deckWithDue);
      }

      setRecentDecks(decks || []);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStreak = (reviews: Review[]): number => {
    const reviewDates = reviews
      .map(r => new Date(r.reviewed_at).toDateString())
      .filter((date, index, array) => array.indexOf(date) === index)
      .sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

    let streak = 0;
    for (let i = 0; i < reviewDates.length; i++) {
      const checkDate = new Date();
      checkDate.setDate(checkDate.getDate() - i);
      
      if (reviewDates.includes(checkDate.toDateString())) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  };

  const calculateAccuracy = (reviews: Review[]): number => {
    if (reviews.length === 0) return 0;
    const correctAnswers = reviews.filter(r => r.grade >= 2).length;
    return Math.round((correctAnswers / reviews.length) * 100);
  };

  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const handleStartStudy = () => {
    if (deckWithDueCards) {
      navigate(`/app/study/${deckWithDueCards}`);
    } else {
      navigate('/app/decks');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-700 border-t-[#00FFE5] mx-auto mb-4"></div>
            <Brain className="w-6 h-6 text-[#00FFE5] absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
          </div>
          <p className="text-gray-300 text-lg">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0A0C10] via-[#0F1419] to-[#0A0C10]">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        {/* Welcome Header */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center space-x-2 text-sm text-gray-400 bg-gray-800/50 px-4 py-2 rounded-full border border-gray-700">
            <Clock className="w-4 h-4" />
            <span>{currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          <h1 className="text-5xl font-bold text-white mb-2">
            {getGreeting()}!
          </h1>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto">
            Ready to supercharge your learning with voice-powered flashcards?
          </p>
        </div>

        {/* Main Study Action */}
        {stats.dueToday > 0 ? (
          <Card className="relative overflow-hidden" neonBorder>
            <div className="absolute inset-0 bg-gradient-to-r from-[#00FFE5]/10 via-transparent to-[#FF006E]/10"></div>
            <CardContent className="relative p-8 text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-[#00FFE5]/20 rounded-full mb-6">
                <Play className="w-10 h-10 text-[#00FFE5]" />
              </div>
              <h2 className="text-3xl font-bold text-white mb-3">
                {stats.dueToday} cards ready for review
              </h2>
              <p className="text-gray-300 text-lg mb-8 max-w-md mx-auto">
                Keep your learning momentum going! Your brain is ready to absorb new knowledge.
              </p>
              <Button
                onClick={handleStartStudy}
                variant="primary"
                size="xl"
                icon={Play}
                neonGlow
                className="text-lg px-12 py-4"
              >
                Start Study Session
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-green-500/10 via-transparent to-blue-500/10"></div>
            <CardContent className="relative p-8 text-center">
              <div className="text-6xl mb-6">🎉</div>
              <h2 className="text-3xl font-bold text-white mb-3">
                All caught up!
              </h2>
              <p className="text-gray-300 text-lg mb-6 max-w-md mx-auto">
                Excellent work! No cards are due for review right now.
                {stats.dueTomorrow > 0 && ` Come back tomorrow for ${stats.dueTomorrow} more cards.`}
              </p>
              {stats.totalDecks === 0 && (
                <Button
                  onClick={() => navigate('/app/create')}
                  variant="outline"
                  size="lg"
                  className="text-lg px-8 py-3"
                >
                  Create Your First Deck
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Due Today */}
          <Card className={`relative overflow-hidden transition-all duration-300 hover:scale-105 ${stats.dueToday > 0 ? 'border-[#00FFE5]/50 shadow-[0_0_20px_rgba(0,255,229,0.2)]' : ''}`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-[#00FFE5]/20 rounded-lg">
                  <Calendar className="w-6 h-6 text-[#00FFE5]" />
                </div>
                {stats.dueToday > 0 && (
                  <div className="w-3 h-3 bg-[#00FFE5] rounded-full animate-pulse"></div>
                )}
              </div>
              <div className="text-3xl font-bold text-white mb-1">{stats.dueToday}</div>
              <div className="text-sm text-gray-400">Due Today</div>
              {stats.dueToday > 0 && (
                <div className="mt-3 text-xs text-[#00FFE5] font-medium">Ready to study!</div>
              )}
            </CardContent>
          </Card>

          {/* Study Streak */}
          <Card className="relative overflow-hidden transition-all duration-300 hover:scale-105">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-[#FF006E]/20 rounded-lg">
                  <Zap className="w-6 h-6 text-[#FF006E]" />
                </div>
                {stats.studyStreak > 0 && (
                  <div className="text-xs text-[#FF006E] font-bold">🔥</div>
                )}
              </div>
              <div className="text-3xl font-bold text-white mb-1">{stats.studyStreak}</div>
              <div className="text-sm text-gray-400">Day Streak</div>
              <div className="mt-3 w-full bg-gray-700 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-[#FF006E] to-[#00FFE5] h-2 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min((stats.studyStreak / 30) * 100, 100)}%` }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Accuracy */}
          <Card className="relative overflow-hidden transition-all duration-300 hover:scale-105">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-green-500/20 rounded-lg">
                  <Target className="w-6 h-6 text-green-400" />
                </div>
                <div className="text-xs text-green-400 font-bold">
                  {stats.accuracy >= 80 ? '🎯' : stats.accuracy >= 60 ? '📈' : '💪'}
                </div>
              </div>
              <div className="text-3xl font-bold text-white mb-1">{stats.accuracy}%</div>
              <div className="text-sm text-gray-400">Accuracy</div>
              <div className="mt-3 w-full bg-gray-700 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-green-400 to-green-300 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${stats.accuracy}%` }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Total Decks */}
          <Card className="relative overflow-hidden transition-all duration-300 hover:scale-105">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-yellow-500/20 rounded-lg">
                  <Brain className="w-6 h-6 text-yellow-400" />
                </div>
                <div className="text-xs text-yellow-400 font-bold">📚</div>
              </div>
              <div className="text-3xl font-bold text-white mb-1">{stats.totalDecks}</div>
              <div className="text-sm text-gray-400">Total Decks</div>
              <div className="mt-3 text-xs text-gray-500">{stats.totalCards} cards total</div>
            </CardContent>
          </Card>
        </div>

        {/* Weekly Progress */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center space-x-2">
                <Award className="w-5 h-5 text-[#00FFE5]" />
                <span>Weekly Progress</span>
              </CardTitle>
              <div className="text-sm text-gray-400">
                {stats.weeklyProgress} / {stats.weeklyGoal} cards
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-300">This week's goal</span>
                <span className="text-[#00FFE5] font-medium">
                  {Math.round((stats.weeklyProgress / stats.weeklyGoal) * 100)}% complete
                </span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-3">
                <div 
                  className="bg-gradient-to-r from-[#00FFE5] to-[#FF006E] h-3 rounded-full transition-all duration-1000 relative overflow-hidden"
                  style={{ width: `${Math.min((stats.weeklyProgress / stats.weeklyGoal) * 100, 100)}%` }}
                >
                  <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                </div>
              </div>
              <div className="flex justify-between text-xs text-gray-400">
                <span>0</span>
                <span>{stats.weeklyGoal}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Decks */}
        {recentDecks.length > 0 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-white flex items-center space-x-2">
                <BookOpen className="w-6 h-6 text-[#00FFE5]" />
                <span>Recent Decks</span>
              </h2>
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-[#00FFE5]"
                onClick={() => navigate('/app/decks')}
              >
                View All
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {recentDecks.map((deck, index) => (
                <Card 
                  key={deck.id} 
                  className="group relative overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(0,255,229,0.2)] cursor-pointer"
                  onClick={() => navigate(`/app/study/${deck.id}`)}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-[#00FFE5]/5 via-transparent to-[#FF006E]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <CardContent className="relative p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className={`p-2 rounded-lg ${
                        index % 4 === 0 ? 'bg-[#00FFE5]/20' :
                        index % 4 === 1 ? 'bg-[#FF006E]/20' :
                        index % 4 === 2 ? 'bg-yellow-500/20' : 'bg-green-500/20'
                      }`}>
                        <Brain className={`w-5 h-5 ${
                          index % 4 === 0 ? 'text-[#00FFE5]' :
                          index % 4 === 1 ? 'text-[#FF006E]' :
                          index % 4 === 2 ? 'text-yellow-400' : 'text-green-400'
                        }`} />
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-[#00FFE5] transition-colors" />
                    </div>
                    
                    <h3 className="font-semibold text-white mb-2 group-hover:text-[#00FFE5] transition-colors line-clamp-2">
                      {deck.title}
                    </h3>
                    
                    <p className="text-gray-400 text-sm mb-4 line-clamp-2">
                      {deck.description || deck.topic || 'No description'}
                    </p>
                    
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-4 text-gray-500">
                        <span className="flex items-center space-x-1">
                          <div className="w-2 h-2 bg-[#00FFE5] rounded-full"></div>
                          <span>{deck.total_cards} cards</span>
                        </span>
                      </div>
                      <span className="text-gray-500">
                        {new Date(deck.updated_at).toLocaleDateString()}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card 
            className="group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-[0_0_20px_rgba(0,255,229,0.2)]"
            onClick={() => navigate('/app/create')}
          >
            <CardContent className="p-6 text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-[#00FFE5]/20 rounded-lg mb-4 group-hover:bg-[#00FFE5]/30 transition-colors">
                <Plus className="w-6 h-6 text-[#00FFE5]" />
              </div>
              <h3 className="font-semibold text-white mb-2">Create New Deck</h3>
              <p className="text-gray-400 text-sm">Generate flashcards with AI</p>
            </CardContent>
          </Card>

          <Card 
            className="group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-[0_0_20px_rgba(255,0,110,0.2)]"
            onClick={() => navigate('/app/stats')}
          >
            <CardContent className="p-6 text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-[#FF006E]/20 rounded-lg mb-4 group-hover:bg-[#FF006E]/30 transition-colors">
                <TrendingUp className="w-6 h-6 text-[#FF006E]" />
              </div>
              <h3 className="font-semibold text-white mb-2">View Stats</h3>
              <p className="text-gray-400 text-sm">Track your progress</p>
            </CardContent>
          </Card>

          <Card 
            className="group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-[0_0_20px_rgba(234,179,8,0.2)]"
            onClick={() => navigate('/app/decks')}
          >
            <CardContent className="p-6 text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-yellow-500/20 rounded-lg mb-4 group-hover:bg-yellow-500/30 transition-colors">
                <BookOpen className="w-6 h-6 text-yellow-400" />
              </div>
              <h3 className="font-semibold text-white mb-2">Browse Decks</h3>
              <p className="text-gray-400 text-sm">Manage your collection</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};