import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  Plus, 
  Brain, 
  Calendar, 
  MoreVertical, 
  Edit3, 
  Trash2, 
  Play, 
  Eye,
  BookOpen,
  Clock,
  Target,
  TrendingUp,
  ChevronDown,
  Grid3X3,
  List,
  SortAsc,
  SortDesc
} from 'lucide-react';
import { Button } from './ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { Modal } from './ui/Modal';
import { supabase, Deck, Card as CardType } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';

interface DeckWithStats extends Deck {
  cards_count: number;
  due_today: number;
  last_studied?: string;
  accuracy?: number;
}

type ViewMode = 'grid' | 'list';
type SortBy = 'updated_at' | 'created_at' | 'title' | 'total_cards';
type SortOrder = 'asc' | 'desc';

export const Decks: React.FC = () => {
  const navigate = useNavigate();
  const [decks, setDecks] = useState<DeckWithStats[]>([]);
  const [filteredDecks, setFilteredDecks] = useState<DeckWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [sortBy, setSortBy] = useState<SortBy>('updated_at');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [selectedDeck, setSelectedDeck] = useState<DeckWithStats | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDeckDetails, setShowDeckDetails] = useState(false);
  const [deckToDelete, setDeckToDelete] = useState<DeckWithStats | null>(null);

  useEffect(() => {
    loadDecks();
  }, []);

  useEffect(() => {
    filterAndSortDecks();
  }, [decks, searchQuery, sortBy, sortOrder]);

  const loadDecks = async () => {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return;

      // Load decks with card counts
      const { data: decksData } = await supabase
        .from('decks')
        .select(`
          *,
          cards(count)
        `)
        .eq('user_id', user.user.id)
        .order('updated_at', { ascending: false });

      if (decksData) {
        // Load reviews to calculate due cards and accuracy
        const { data: reviews } = await supabase
          .from('reviews')
          .select('*')
          .eq('user_id', user.user.id);

        const decksWithStats: DeckWithStats[] = decksData.map(deck => {
          const deckReviews = reviews?.filter(r => 
            r.card_id && deck.id // This would need proper join in real implementation
          ) || [];

          const dueToday = deckReviews.filter(r => 
            new Date(r.next_due) <= new Date()
          ).length;

          const accuracy = deckReviews.length > 0 
            ? Math.round((deckReviews.filter(r => r.grade >= 2).length / deckReviews.length) * 100)
            : 0;

          const lastStudied = deckReviews.length > 0 
            ? deckReviews.sort((a, b) => new Date(b.reviewed_at).getTime() - new Date(a.reviewed_at).getTime())[0].reviewed_at
            : undefined;

          return {
            ...deck,
            cards_count: Array.isArray(deck.cards) ? deck.cards.length : deck.total_cards || 0,
            due_today: dueToday,
            last_studied: lastStudied,
            accuracy
          };
        });

        setDecks(decksWithStats);
      }
    } catch (error) {
      console.error('Error loading decks:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortDecks = () => {
    let filtered = decks.filter(deck =>
      deck.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (deck.description && deck.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (deck.topic && deck.topic.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    // Sort decks
    filtered.sort((a, b) => {
      let aValue: any = a[sortBy];
      let bValue: any = b[sortBy];

      if (sortBy === 'title') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      } else if (sortBy === 'updated_at' || sortBy === 'created_at') {
        aValue = new Date(aValue).getTime();
        bValue = new Date(bValue).getTime();
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    setFilteredDecks(filtered);
  };

  const handleDeleteDeck = async (deck: DeckWithStats) => {
    setDeckToDelete(deck);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deckToDelete) return;

    try {
      const { error } = await supabase
        .from('decks')
        .delete()
        .eq('id', deckToDelete.id);

      if (error) throw error;

      setDecks(prev => prev.filter(d => d.id !== deckToDelete.id));
      setShowDeleteModal(false);
      setDeckToDelete(null);
    } catch (error) {
      console.error('Error deleting deck:', error);
    }
  };

  const handleStudyDeck = (deck: DeckWithStats) => {
    navigate(`/app/study/${deck.id}`);
  };

  const handleViewDeck = (deck: DeckWithStats) => {
    setSelectedDeck(deck);
    setShowDeckDetails(true);
  };

  const getDeckIcon = (index: number) => {
    const icons = [Brain, BookOpen, Target, TrendingUp];
    const colors = ['text-[#00FFE5]', 'text-[#FF006E]', 'text-yellow-400', 'text-green-400'];
    const bgColors = ['bg-[#00FFE5]/20', 'bg-[#FF006E]/20', 'bg-yellow-500/20', 'bg-green-500/20'];
    
    const IconComponent = icons[index % icons.length];
    return {
      Icon: IconComponent,
      color: colors[index % colors.length],
      bgColor: bgColors[index % bgColors.length]
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-700 border-t-[#00FFE5] mx-auto mb-4"></div>
            <Brain className="w-6 h-6 text-[#00FFE5] absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
          </div>
          <p className="text-gray-300 text-lg">Loading your decks...</p>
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
            <h1 className="text-4xl font-bold text-white mb-2">Your Decks</h1>
            <p className="text-gray-300 text-lg">
              Manage and study your flashcard collections
            </p>
          </div>
          
          <Button
            onClick={() => navigate('/app/create')}
            variant="primary"
            size="lg"
            icon={Plus}
            neonGlow
            className="self-start lg:self-auto"
          >
            Create New Deck
          </Button>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardContent className="p-6 text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-[#00FFE5]/20 rounded-lg mb-4">
                <BookOpen className="w-6 h-6 text-[#00FFE5]" />
              </div>
              <div className="text-2xl font-bold text-white">{decks.length}</div>
              <div className="text-sm text-gray-400">Total Decks</div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-[#FF006E]/20 rounded-lg mb-4">
                <Target className="w-6 h-6 text-[#FF006E]" />
              </div>
              <div className="text-2xl font-bold text-white">
                {decks.reduce((sum, deck) => sum + deck.cards_count, 0)}
              </div>
              <div className="text-sm text-gray-400">Total Cards</div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-yellow-500/20 rounded-lg mb-4">
                <Clock className="w-6 h-6 text-yellow-400" />
              </div>
              <div className="text-2xl font-bold text-white">
                {decks.reduce((sum, deck) => sum + deck.due_today, 0)}
              </div>
              <div className="text-sm text-gray-400">Due Today</div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-green-500/20 rounded-lg mb-4">
                <TrendingUp className="w-6 h-6 text-green-400" />
              </div>
              <div className="text-2xl font-bold text-white">
                {decks.length > 0 ? Math.round(decks.reduce((sum, deck) => sum + (deck.accuracy || 0), 0) / decks.length) : 0}%
              </div>
              <div className="text-sm text-gray-400">Avg Accuracy</div>
            </CardContent>
          </Card>
        </div>

        {/* Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search decks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#00FFE5] focus:border-transparent backdrop-blur-sm"
            />
          </div>

          {/* Controls */}
          <div className="flex items-center space-x-4">
            {/* Sort */}
            <div className="relative">
              <select
                value={`${sortBy}-${sortOrder}`}
                onChange={(e) => {
                  const [field, order] = e.target.value.split('-');
                  setSortBy(field as SortBy);
                  setSortOrder(order as SortOrder);
                }}
                className="appearance-none bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-2 pr-8 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#00FFE5] focus:border-transparent backdrop-blur-sm"
              >
                <option value="updated_at-desc">Recently Updated</option>
                <option value="created_at-desc">Recently Created</option>
                <option value="title-asc">Name A-Z</option>
                <option value="title-desc">Name Z-A</option>
                <option value="total_cards-desc">Most Cards</option>
                <option value="total_cards-asc">Fewest Cards</option>
              </select>
              <ChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>

            {/* View Mode */}
            <div className="flex items-center bg-gray-800/50 rounded-lg p-1 border border-gray-700">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded transition-colors ${
                  viewMode === 'grid' 
                    ? 'bg-[#00FFE5] text-gray-900' 
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded transition-colors ${
                  viewMode === 'list' 
                    ? 'bg-[#00FFE5] text-gray-900' 
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Decks Grid/List */}
        {filteredDecks.length === 0 ? (
          <Card className="text-center py-16">
            <CardContent>
              <div className="text-6xl mb-6">📚</div>
              <h3 className="text-2xl font-bold text-white mb-4">
                {searchQuery ? 'No decks found' : 'No decks yet'}
              </h3>
              <p className="text-gray-400 mb-8 max-w-md mx-auto">
                {searchQuery 
                  ? 'Try adjusting your search terms or create a new deck.'
                  : 'Create your first deck to start learning with voice-powered flashcards.'
                }
              </p>
              {!searchQuery && (
                <Button
                  onClick={() => navigate('/app/create')}
                  variant="primary"
                  size="lg"
                  icon={Plus}
                  neonGlow
                >
                  Create Your First Deck
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className={
            viewMode === 'grid' 
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
              : 'space-y-4'
          }>
            {filteredDecks.map((deck, index) => {
              const { Icon, color, bgColor } = getDeckIcon(index);
              
              if (viewMode === 'list') {
                return (
                  <Card key={deck.id} className="group transition-all duration-300 hover:shadow-[0_0_20px_rgba(0,255,229,0.2)]">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4 flex-1">
                          <div className={`p-3 rounded-lg ${bgColor}`}>
                            <Icon className={`w-6 h-6 ${color}`} />
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-white text-lg mb-1 truncate">
                              {deck.title}
                            </h3>
                            <p className="text-gray-400 text-sm line-clamp-2">
                              {deck.description || deck.topic || 'No description'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-6 text-sm text-gray-400">
                          <div className="text-center">
                            <div className="text-white font-medium">{deck.cards_count}</div>
                            <div>Cards</div>
                          </div>
                          
                          <div className="text-center">
                            <div className={`font-medium ${deck.due_today > 0 ? 'text-[#00FFE5]' : 'text-white'}`}>
                              {deck.due_today}
                            </div>
                            <div>Due</div>
                          </div>
                          
                          <div className="text-center">
                            <div className="text-white font-medium">{deck.accuracy || 0}%</div>
                            <div>Accuracy</div>
                          </div>

                          <div className="flex items-center space-x-2">
                            {deck.due_today > 0 && (
                              <Button
                                onClick={() => handleStudyDeck(deck)}
                                variant="primary"
                                size="sm"
                                icon={Play}
                              >
                                Study
                              </Button>
                            )}
                            
                            <Button
                              onClick={() => handleViewDeck(deck)}
                              variant="ghost"
                              size="sm"
                              icon={Eye}
                            />
                            
                            <div className="relative group">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="p-2"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                              
                              <div className="absolute right-0 top-full mt-2 w-48 bg-gray-800 border border-gray-700 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10">
                                <button
                                  onClick={() => handleViewDeck(deck)}
                                  className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:text-white hover:bg-gray-700 flex items-center space-x-2"
                                >
                                  <Eye className="w-4 h-4" />
                                  <span>View Details</span>
                                </button>
                                <button
                                  className="w-full px-4 py-2 text-left text-sm text-gray-300 hover:text-white hover:bg-gray-700 flex items-center space-x-2"
                                >
                                  <Edit3 className="w-4 h-4" />
                                  <span>Edit Deck</span>
                                </button>
                                <button
                                  onClick={() => handleDeleteDeck(deck)}
                                  className="w-full px-4 py-2 text-left text-sm text-red-400 hover:text-red-300 hover:bg-gray-700 flex items-center space-x-2"
                                >
                                  <Trash2 className="w-4 h-4" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              }

              return (
                <Card 
                  key={deck.id} 
                  className="group relative overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(0,255,229,0.2)] cursor-pointer"
                  onClick={() => handleViewDeck(deck)}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-[#00FFE5]/5 via-transparent to-[#FF006E]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  
                  <CardContent className="relative p-6">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className={`p-3 rounded-lg ${bgColor}`}>
                        <Icon className={`w-6 h-6 ${color}`} />
                      </div>
                      
                      {deck.due_today > 0 && (
                        <div className="bg-[#00FFE5] text-gray-900 text-xs font-bold px-2 py-1 rounded-full">
                          {deck.due_today} due
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <h3 className="font-semibold text-white text-lg mb-2 group-hover:text-[#00FFE5] transition-colors line-clamp-2">
                      {deck.title}
                    </h3>
                    
                    <p className="text-gray-400 text-sm mb-4 line-clamp-3">
                      {deck.description || deck.topic || 'No description'}
                    </p>

                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-4 mb-4 text-center">
                      <div>
                        <div className="text-white font-semibold">{deck.cards_count}</div>
                        <div className="text-xs text-gray-400">Cards</div>
                      </div>
                      <div>
                        <div className="text-white font-semibold">{deck.accuracy || 0}%</div>
                        <div className="text-xs text-gray-400">Accuracy</div>
                      </div>
                      <div>
                        <div className="text-white font-semibold">
                          {deck.last_studied 
                            ? new Date(deck.last_studied).toLocaleDateString()
                            : 'Never'
                          }
                        </div>
                        <div className="text-xs text-gray-400">Last Study</div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between">
                      {deck.due_today > 0 ? (
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStudyDeck(deck);
                          }}
                          variant="primary"
                          size="sm"
                          icon={Play}
                          className="flex-1 mr-2"
                        >
                          Study Now
                        </Button>
                      ) : (
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewDeck(deck);
                          }}
                          variant="outline"
                          size="sm"
                          icon={Eye}
                          className="flex-1 mr-2"
                        >
                          View Details
                        </Button>
                      )}
                      
                      <div className="relative group/menu">
                        <Button
                          onClick={(e) => e.stopPropagation()}
                          variant="ghost"
                          size="sm"
                          className="p-2"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                        
                        <div className="absolute right-0 top-full mt-2 w-40 bg-gray-800 border border-gray-700 rounded-lg shadow-xl opacity-0 invisible group-hover/menu:opacity-100 group-hover/menu:visible transition-all duration-200 z-10">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewDeck(deck);
                            }}
                            className="w-full px-3 py-2 text-left text-sm text-gray-300 hover:text-white hover:bg-gray-700 flex items-center space-x-2"
                          >
                            <Eye className="w-3 h-3" />
                            <span>View</span>
                          </button>
                          <button
                            onClick={(e) => e.stopPropagation()}
                            className="w-full px-3 py-2 text-left text-sm text-gray-300 hover:text-white hover:bg-gray-700 flex items-center space-x-2"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteDeck(deck);
                            }}
                            className="w-full px-3 py-2 text-left text-sm text-red-400 hover:text-red-300 hover:bg-gray-700 flex items-center space-x-2"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Delete Confirmation Modal */}
        <Modal
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          title="Delete Deck"
          size="md"
        >
          <div className="space-y-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-8 h-8 text-red-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">
                Are you sure you want to delete "{deckToDelete?.title}"?
              </h3>
              <p className="text-gray-400">
                This action cannot be undone. All cards and study progress will be permanently deleted.
              </p>
            </div>
            
            <div className="flex space-x-4">
              <Button
                onClick={() => setShowDeleteModal(false)}
                variant="ghost"
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={confirmDelete}
                variant="secondary"
                className="flex-1"
              >
                Delete Deck
              </Button>
            </div>
          </div>
        </Modal>

        {/* Deck Details Modal */}
        {selectedDeck && (
          <Modal
            isOpen={showDeckDetails}
            onClose={() => setShowDeckDetails(false)}
            title={selectedDeck.title}
            size="lg"
          >
            <div className="space-y-6">
              {/* Deck Info */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-gray-700/50 rounded-lg">
                  <div className="text-2xl font-bold text-white">{selectedDeck.cards_count}</div>
                  <div className="text-sm text-gray-400">Total Cards</div>
                </div>
                <div className="text-center p-4 bg-gray-700/50 rounded-lg">
                  <div className="text-2xl font-bold text-[#00FFE5]">{selectedDeck.due_today}</div>
                  <div className="text-sm text-gray-400">Due Today</div>
                </div>
                <div className="text-center p-4 bg-gray-700/50 rounded-lg">
                  <div className="text-2xl font-bold text-green-400">{selectedDeck.accuracy || 0}%</div>
                  <div className="text-sm text-gray-400">Accuracy</div>
                </div>
              </div>

              {/* Description */}
              {selectedDeck.description && (
                <div>
                  <h4 className="font-semibold text-white mb-2">Description</h4>
                  <p className="text-gray-300">{selectedDeck.description}</p>
                </div>
              )}

              {/* Topic */}
              {selectedDeck.topic && (
                <div>
                  <h4 className="font-semibold text-white mb-2">Topic</h4>
                  <p className="text-gray-300">{selectedDeck.topic}</p>
                </div>
              )}

              {/* Dates */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-400">Created:</span>
                  <span className="text-white ml-2">
                    {new Date(selectedDeck.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">Last Updated:</span>
                  <span className="text-white ml-2">
                    {new Date(selectedDeck.updated_at).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex space-x-4">
                {selectedDeck.due_today > 0 && (
                  <Button
                    onClick={() => {
                      setShowDeckDetails(false);
                      handleStudyDeck(selectedDeck);
                    }}
                    variant="primary"
                    icon={Play}
                    neonGlow
                    className="flex-1"
                  >
                    Study Now
                  </Button>
                )}
                <Button
                  variant="outline"
                  icon={Edit3}
                  className="flex-1"
                >
                  Edit Deck
                </Button>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </div>
  );
};