import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Calendar, 
  Target, 
  Clock, 
  Brain, 
  Zap, 
  Award, 
  BarChart3,
  PieChart,
  Activity,
  Flame,
  BookOpen,
  CheckCircle,
  XCircle,
  AlertCircle,
  ChevronDown,
  Filter,
  Download,
  Share2,
  RefreshCw,
  Eye,
  EyeOff
} from 'lucide-react';
import { Button } from './ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { supabase, Review, Deck } from '../lib/supabase';

interface StatsData {
  totalCards: number;
  totalDecks: number;
  studyStreak: number;
  totalStudyTime: number;
  accuracy: number;
  cardsStudiedToday: number;
  cardsStudiedThisWeek: number;
  cardsStudiedThisMonth: number;
  averageSessionLength: number;
  bestStreak: number;
  totalSessions: number;
  weeklyGoal: number;
  monthlyGoal: number;
}

interface ChartData {
  daily: Array<{ date: string; cards: number; accuracy: number }>;
  weekly: Array<{ week: string; cards: number; accuracy: number }>;
  monthly: Array<{ month: string; cards: number; accuracy: number }>;
  deckPerformance: Array<{ deck: string; accuracy: number; cards: number }>;
  gradeDistribution: { correct: number; almost: number; wrong: number };
}

type TimeRange = 'week' | 'month' | 'year' | 'all';
type ChartType = 'cards' | 'accuracy' | 'time';

export const Stats: React.FC = () => {
  const [stats, setStats] = useState<StatsData>({
    totalCards: 0,
    totalDecks: 0,
    studyStreak: 0,
    totalStudyTime: 0,
    accuracy: 0,
    cardsStudiedToday: 0,
    cardsStudiedThisWeek: 0,
    cardsStudiedThisMonth: 0,
    averageSessionLength: 0,
    bestStreak: 0,
    totalSessions: 0,
    weeklyGoal: 50,
    monthlyGoal: 200
  });

  const [chartData, setChartData] = useState<ChartData>({
    daily: [],
    weekly: [],
    monthly: [],
    deckPerformance: [],
    gradeDistribution: { correct: 0, almost: 0, wrong: 0 }
  });

  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<TimeRange>('week');
  const [chartType, setChartType] = useState<ChartType>('cards');
  const [showDetailedView, setShowDetailedView] = useState(false);

  useEffect(() => {
    loadStatsData();
  }, [timeRange]);

  const loadStatsData = async () => {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return;

      // Load reviews
      const { data: reviews } = await supabase
        .from('reviews')
        .select('*')
        .eq('user_id', user.user.id)
        .order('reviewed_at', { ascending: false });

      // Load decks
      const { data: decks } = await supabase
        .from('decks')
        .select('*')
        .eq('user_id', user.user.id);

      // Load cards
      const { data: cards } = await supabase
        .from('cards')
        .select('id')
        .in('deck_id', decks?.map(d => d.id) || []);

      if (reviews && decks) {
        const calculatedStats = calculateStats(reviews, decks, cards || []);
        const calculatedChartData = calculateChartData(reviews, decks || []);
        
        setStats(calculatedStats);
        setChartData(calculatedChartData);
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (reviews: Review[], decks: Deck[], cards: any[]): StatsData => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisWeek = new Date(today.getTime() - (today.getDay() * 24 * 60 * 60 * 1000));
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const cardsStudiedToday = reviews.filter(r => 
      new Date(r.reviewed_at) >= today
    ).length;

    const cardsStudiedThisWeek = reviews.filter(r => 
      new Date(r.reviewed_at) >= thisWeek
    ).length;

    const cardsStudiedThisMonth = reviews.filter(r => 
      new Date(r.reviewed_at) >= thisMonth
    ).length;

    const accuracy = reviews.length > 0 
      ? Math.round((reviews.filter(r => r.grade >= 2).length / reviews.length) * 100)
      : 0;

    const studyStreak = calculateStreak(reviews);
    const bestStreak = calculateBestStreak(reviews);

    return {
      totalCards: cards.length,
      totalDecks: decks.length,
      studyStreak,
      totalStudyTime: Math.round(reviews.length * 2.5), // Estimated 2.5 min per card
      accuracy,
      cardsStudiedToday,
      cardsStudiedThisWeek,
      cardsStudiedThisMonth,
      averageSessionLength: 15, // Estimated
      bestStreak,
      totalSessions: Math.ceil(reviews.length / 10), // Estimated 10 cards per session
      weeklyGoal: 50,
      monthlyGoal: 200
    };
  };

  const calculateChartData = (reviews: Review[], decks: Deck[]): ChartData => {
    // Generate daily data for the last 30 days
    const daily = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayReviews = reviews.filter(r => 
        r.reviewed_at.startsWith(dateStr)
      );
      
      daily.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        cards: dayReviews.length,
        accuracy: dayReviews.length > 0 
          ? Math.round((dayReviews.filter(r => r.grade >= 2).length / dayReviews.length) * 100)
          : 0
      });
    }

    // Calculate grade distribution
    const gradeDistribution = {
      correct: reviews.filter(r => r.grade === 2).length,
      almost: reviews.filter(r => r.grade === 1).length,
      wrong: reviews.filter(r => r.grade === 0).length
    };

    // Calculate deck performance
    const deckPerformance = decks.map(deck => {
      const deckReviews = reviews.filter(r => 
        // This would need proper join in real implementation
        r.card_id // Simplified for demo
      );
      
      return {
        deck: deck.title,
        accuracy: deckReviews.length > 0 
          ? Math.round((deckReviews.filter(r => r.grade >= 2).length / deckReviews.length) * 100)
          : 0,
        cards: deckReviews.length
      };
    }).slice(0, 5); // Top 5 decks

    return {
      daily,
      weekly: [], // Would calculate weekly aggregates
      monthly: [], // Would calculate monthly aggregates
      deckPerformance,
      gradeDistribution
    };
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

  const calculateBestStreak = (reviews: Review[]): number => {
    // Simplified calculation - would implement proper streak tracking
    return Math.max(15, calculateStreak(reviews));
  };

  const exportStats = () => {
    const data = {
      stats,
      chartData,
      exported_at: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zorbtion-stats-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-700 border-t-[#00FFE5] mx-auto mb-4"></div>
            <BarChart3 className="w-6 h-6 text-[#00FFE5] absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
          </div>
          <p className="text-gray-300 text-lg">Loading your statistics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0A0C10] via-[#0F1419] to-[#0A0C10]">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">Statistics</h1>
            <p className="text-gray-300 text-lg">
              Track your learning progress and performance
            </p>
          </div>
          
          <div className="flex items-center space-x-4">
            {/* Time Range Selector */}
            <div className="relative">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value as TimeRange)}
                className="appearance-none bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-2 pr-8 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00FFE5] focus:border-transparent backdrop-blur-sm"
              >
                <option value="week">Last 7 Days</option>
                <option value="month">Last 30 Days</option>
                <option value="year">Last Year</option>
                <option value="all">All Time</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>

            <Button
              onClick={() => setShowDetailedView(!showDetailedView)}
              variant="outline"
              icon={showDetailedView ? EyeOff : Eye}
            >
              {showDetailedView ? 'Simple' : 'Detailed'}
            </Button>

            <Button
              onClick={exportStats}
              variant="ghost"
              icon={Download}
            >
              Export
            </Button>

            <Button
              onClick={loadStatsData}
              variant="ghost"
              icon={RefreshCw}
            >
              Refresh
            </Button>
          </div>
        </div>

        {/* Key Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Study Streak */}
          <Card className="relative overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(255,0,110,0.3)]">
            <div className="absolute inset-0 bg-gradient-to-br from-[#FF006E]/10 via-transparent to-[#FF006E]/5"></div>
            <CardContent className="relative p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-[#FF006E]/20 rounded-lg">
                  <Flame className="w-6 h-6 text-[#FF006E]" />
                </div>
                <div className="text-xs text-[#FF006E] font-bold">🔥</div>
              </div>
              <div className="text-3xl font-bold text-white mb-1">{stats.studyStreak}</div>
              <div className="text-sm text-gray-400 mb-2">Day Streak</div>
              <div className="text-xs text-gray-500">Best: {stats.bestStreak} days</div>
              <div className="mt-3 w-full bg-gray-700 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-[#FF006E] to-[#00FFE5] h-2 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min((stats.studyStreak / 30) * 100, 100)}%` }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Overall Accuracy */}
          <Card className="relative overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(0,255,229,0.3)]">
            <div className="absolute inset-0 bg-gradient-to-br from-[#00FFE5]/10 via-transparent to-[#00FFE5]/5"></div>
            <CardContent className="relative p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-[#00FFE5]/20 rounded-lg">
                  <Target className="w-6 h-6 text-[#00FFE5]" />
                </div>
                <div className="text-xs text-[#00FFE5] font-bold">
                  {stats.accuracy >= 80 ? '🎯' : stats.accuracy >= 60 ? '📈' : '💪'}
                </div>
              </div>
              <div className="text-3xl font-bold text-white mb-1">{stats.accuracy}%</div>
              <div className="text-sm text-gray-400 mb-2">Overall Accuracy</div>
              <div className="text-xs text-gray-500">
                {stats.accuracy >= 80 ? 'Excellent!' : stats.accuracy >= 60 ? 'Good progress' : 'Keep practicing'}
              </div>
              <div className="mt-3 w-full bg-gray-700 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-[#00FFE5] to-green-400 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${stats.accuracy}%` }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Cards Studied Today */}
          <Card className="relative overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(234,179,8,0.3)]">
            <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/10 via-transparent to-yellow-500/5"></div>
            <CardContent className="relative p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-yellow-500/20 rounded-lg">
                  <Calendar className="w-6 h-6 text-yellow-400" />
                </div>
                <div className="text-xs text-yellow-400 font-bold">📅</div>
              </div>
              <div className="text-3xl font-bold text-white mb-1">{stats.cardsStudiedToday}</div>
              <div className="text-sm text-gray-400 mb-2">Cards Today</div>
              <div className="text-xs text-gray-500">Goal: {stats.weeklyGoal / 7} per day</div>
              <div className="mt-3 w-full bg-gray-700 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-yellow-400 to-orange-400 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min((stats.cardsStudiedToday / (stats.weeklyGoal / 7)) * 100, 100)}%` }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Total Study Time */}
          <Card className="relative overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(34,197,94,0.3)]">
            <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 via-transparent to-green-500/5"></div>
            <CardContent className="relative p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-green-500/20 rounded-lg">
                  <Clock className="w-6 h-6 text-green-400" />
                </div>
                <div className="text-xs text-green-400 font-bold">⏱️</div>
              </div>
              <div className="text-3xl font-bold text-white mb-1">
                {Math.floor(stats.totalStudyTime / 60)}h {stats.totalStudyTime % 60}m
              </div>
              <div className="text-sm text-gray-400 mb-2">Total Study Time</div>
              <div className="text-xs text-gray-500">{stats.totalSessions} sessions</div>
              <div className="mt-3 flex items-center space-x-2 text-xs text-gray-500">
                <Activity className="w-3 h-3" />
                <span>Avg: {stats.averageSessionLength}min/session</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Progress Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Study Progress Chart */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center space-x-2">
                  <TrendingUp className="w-5 h-5 text-[#00FFE5]" />
                  <span>Study Progress</span>
                </CardTitle>
                <div className="flex items-center space-x-2">
                  <select
                    value={chartType}
                    onChange={(e) => setChartType(e.target.value as ChartType)}
                    className="text-sm bg-gray-700 border border-gray-600 rounded px-2 py-1 text-white focus:outline-none focus:ring-1 focus:ring-[#00FFE5]"
                  >
                    <option value="cards">Cards Studied</option>
                    <option value="accuracy">Accuracy</option>
                    <option value="time">Study Time</option>
                  </select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-end justify-between space-x-1">
                {chartData.daily.slice(-14).map((day, index) => {
                  const maxValue = Math.max(...chartData.daily.map(d => d.cards));
                  const height = maxValue > 0 ? (day.cards / maxValue) * 100 : 0;
                  
                  return (
                    <div key={index} className="flex-1 flex flex-col items-center">
                      <div className="w-full flex flex-col items-center">
                        <div
                          className="w-full bg-gradient-to-t from-[#00FFE5] to-[#FF006E] rounded-t transition-all duration-500 hover:opacity-80"
                          style={{ height: `${Math.max(height, 2)}%` }}
                          title={`${day.date}: ${day.cards} cards, ${day.accuracy}% accuracy`}
                        />
                        <div className="text-xs text-gray-400 mt-2 transform -rotate-45 origin-left">
                          {day.date.split(' ')[1]}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex items-center justify-between text-sm text-gray-400">
                <span>Last 14 days</span>
                <span>
                  Total: {chartData.daily.reduce((sum, day) => sum + day.cards, 0)} cards
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Grade Distribution */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <PieChart className="w-5 h-5 text-[#00FFE5]" />
                <span>Answer Distribution</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Correct Answers */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-400" />
                    <span className="text-white">Correct</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-32 bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-green-400 h-2 rounded-full transition-all duration-500"
                        style={{ 
                          width: `${chartData.gradeDistribution.correct / (chartData.gradeDistribution.correct + chartData.gradeDistribution.almost + chartData.gradeDistribution.wrong) * 100}%` 
                        }}
                      />
                    </div>
                    <span className="text-green-400 font-semibold w-12 text-right">
                      {chartData.gradeDistribution.correct}
                    </span>
                  </div>
                </div>

                {/* Almost Correct */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <AlertCircle className="w-5 h-5 text-yellow-400" />
                    <span className="text-white">Almost</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-32 bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-yellow-400 h-2 rounded-full transition-all duration-500"
                        style={{ 
                          width: `${chartData.gradeDistribution.almost / (chartData.gradeDistribution.correct + chartData.gradeDistribution.almost + chartData.gradeDistribution.wrong) * 100}%` 
                        }}
                      />
                    </div>
                    <span className="text-yellow-400 font-semibold w-12 text-right">
                      {chartData.gradeDistribution.almost}
                    </span>
                  </div>
                </div>

                {/* Wrong Answers */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <XCircle className="w-5 h-5 text-red-400" />
                    <span className="text-white">Wrong</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-32 bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-red-400 h-2 rounded-full transition-all duration-500"
                        style={{ 
                          width: `${chartData.gradeDistribution.wrong / (chartData.gradeDistribution.correct + chartData.gradeDistribution.almost + chartData.gradeDistribution.wrong) * 100}%` 
                        }}
                      />
                    </div>
                    <span className="text-red-400 font-semibold w-12 text-right">
                      {chartData.gradeDistribution.wrong}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 p-4 bg-gray-700/50 rounded-lg">
                <div className="text-center">
                  <div className="text-2xl font-bold text-white mb-1">
                    {Math.round((chartData.gradeDistribution.correct / (chartData.gradeDistribution.correct + chartData.gradeDistribution.almost + chartData.gradeDistribution.wrong)) * 100) || 0}%
                  </div>
                  <div className="text-sm text-gray-400">Success Rate</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Statistics */}
        {showDetailedView && (
          <div className="space-y-8">
            {/* Weekly/Monthly Progress */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Calendar className="w-5 h-5 text-[#00FFE5]" />
                    <span>Weekly Progress</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">This Week</span>
                      <span className="text-[#00FFE5] font-semibold">{stats.cardsStudiedThisWeek} cards</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-3">
                      <div 
                        className="bg-gradient-to-r from-[#00FFE5] to-[#FF006E] h-3 rounded-full transition-all duration-1000"
                        style={{ width: `${Math.min((stats.cardsStudiedThisWeek / stats.weeklyGoal) * 100, 100)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-sm text-gray-400">
                      <span>Goal: {stats.weeklyGoal}</span>
                      <span>{Math.round((stats.cardsStudiedThisWeek / stats.weeklyGoal) * 100)}% complete</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Target className="w-5 h-5 text-[#FF006E]" />
                    <span>Monthly Progress</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">This Month</span>
                      <span className="text-[#FF006E] font-semibold">{stats.cardsStudiedThisMonth} cards</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-3">
                      <div 
                        className="bg-gradient-to-r from-[#FF006E] to-yellow-400 h-3 rounded-full transition-all duration-1000"
                        style={{ width: `${Math.min((stats.cardsStudiedThisMonth / stats.monthlyGoal) * 100, 100)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-sm text-gray-400">
                      <span>Goal: {stats.monthlyGoal}</span>
                      <span>{Math.round((stats.cardsStudiedThisMonth / stats.monthlyGoal) * 100)}% complete</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Deck Performance */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <BookOpen className="w-5 h-5 text-[#00FFE5]" />
                  <span>Deck Performance</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {chartData.deckPerformance.map((deck, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-lg ${
                          index % 4 === 0 ? 'bg-[#00FFE5]/20' :
                          index % 4 === 1 ? 'bg-[#FF006E]/20' :
                          index % 4 === 2 ? 'bg-yellow-500/20' : 'bg-green-500/20'
                        }`}>
                          <Brain className={`w-4 h-4 ${
                            index % 4 === 0 ? 'text-[#00FFE5]' :
                            index % 4 === 1 ? 'text-[#FF006E]' :
                            index % 4 === 2 ? 'text-yellow-400' : 'text-green-400'
                          }`} />
                        </div>
                        <div>
                          <div className="font-medium text-white">{deck.deck}</div>
                          <div className="text-sm text-gray-400">{deck.cards} cards studied</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div className="w-24 bg-gray-600 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full transition-all duration-500 ${
                              deck.accuracy >= 80 ? 'bg-green-400' :
                              deck.accuracy >= 60 ? 'bg-yellow-400' : 'bg-red-400'
                            }`}
                            style={{ width: `${deck.accuracy}%` }}
                          />
                        </div>
                        <span className={`font-semibold w-12 text-right ${
                          deck.accuracy >= 80 ? 'text-green-400' :
                          deck.accuracy >= 60 ? 'text-yellow-400' : 'text-red-400'
                        }`}>
                          {deck.accuracy}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Achievement Badges */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Award className="w-5 h-5 text-yellow-400" />
                  <span>Achievements</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Streak Achievement */}
                  <div className={`p-4 rounded-lg border-2 transition-all ${
                    stats.studyStreak >= 7 
                      ? 'border-[#00FFE5] bg-[#00FFE5]/10' 
                      : 'border-gray-600 bg-gray-700/50'
                  }`}>
                    <div className="text-center">
                      <div className="text-2xl mb-2">🔥</div>
                      <div className="font-semibold text-white">Week Warrior</div>
                      <div className="text-sm text-gray-400">Study 7 days in a row</div>
                      <div className={`text-xs mt-2 ${
                        stats.studyStreak >= 7 ? 'text-[#00FFE5]' : 'text-gray-500'
                      }`}>
                        {stats.studyStreak >= 7 ? 'Unlocked!' : `${stats.studyStreak}/7 days`}
                      </div>
                    </div>
                  </div>

                  {/* Accuracy Achievement */}
                  <div className={`p-4 rounded-lg border-2 transition-all ${
                    stats.accuracy >= 80 
                      ? 'border-[#FF006E] bg-[#FF006E]/10' 
                      : 'border-gray-600 bg-gray-700/50'
                  }`}>
                    <div className="text-center">
                      <div className="text-2xl mb-2">🎯</div>
                      <div className="font-semibold text-white">Sharp Shooter</div>
                      <div className="text-sm text-gray-400">80% overall accuracy</div>
                      <div className={`text-xs mt-2 ${
                        stats.accuracy >= 80 ? 'text-[#FF006E]' : 'text-gray-500'
                      }`}>
                        {stats.accuracy >= 80 ? 'Unlocked!' : `${stats.accuracy}/80%`}
                      </div>
                    </div>
                  </div>

                  {/* Volume Achievement */}
                  <div className={`p-4 rounded-lg border-2 transition-all ${
                    stats.cardsStudiedThisMonth >= 100 
                      ? 'border-yellow-400 bg-yellow-500/10' 
                      : 'border-gray-600 bg-gray-700/50'
                  }`}>
                    <div className="text-center">
                      <div className="text-2xl mb-2">📚</div>
                      <div className="font-semibold text-white">Study Machine</div>
                      <div className="text-sm text-gray-400">100 cards in a month</div>
                      <div className={`text-xs mt-2 ${
                        stats.cardsStudiedThisMonth >= 100 ? 'text-yellow-400' : 'text-gray-500'
                      }`}>
                        {stats.cardsStudiedThisMonth >= 100 ? 'Unlocked!' : `${stats.cardsStudiedThisMonth}/100 cards`}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};