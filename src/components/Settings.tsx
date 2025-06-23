import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon,
  User,
  Mic,
  Volume2,
  Palette,
  Shield,
  Bell,
  Download,
  Upload,
  Trash2,
  Save,
  Eye,
  EyeOff,
  Globe,
  Zap,
  Brain,
  Clock,
  Target,
  LogOut,
  ChevronRight,
  Check,
  X,
  AlertTriangle,
  Info
} from 'lucide-react';
import { Button } from './ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { Modal } from './ui/Modal';
import { supabase } from '../lib/supabase';

interface UserPreferences {
  theme: 'dark' | 'light';
  language: string;
  audio_storage: boolean;
  notifications: {
    study_reminders: boolean;
    daily_goals: boolean;
    streak_alerts: boolean;
  };
  study: {
    auto_play_audio: boolean;
    show_accuracy: boolean;
    daily_goal: number;
    session_length: number;
  };
  privacy: {
    analytics: boolean;
    crash_reports: boolean;
  };
}

interface AudioTestState {
  isRecording: boolean;
  isPlaying: boolean;
  hasRecording: boolean;
  audioUrl: string | null;
}

export const Settings: React.FC = () => {
  const [user, setUser] = useState<any>(null);
  const [preferences, setPreferences] = useState<UserPreferences>({
    theme: 'dark',
    language: 'en',
    audio_storage: false,
    notifications: {
      study_reminders: true,
      daily_goals: true,
      streak_alerts: true,
    },
    study: {
      auto_play_audio: false,
      show_accuracy: true,
      daily_goal: 50,
      session_length: 20,
    },
    privacy: {
      analytics: true,
      crash_reports: true,
    }
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [audioTest, setAudioTest] = useState<AudioTestState>({
    isRecording: false,
    isPlaying: false,
    hasRecording: false,
    audioUrl: null
  });
  const [activeSection, setActiveSection] = useState<string>('profile');

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUser(user);
        
        // Load user preferences from database
        const { data: userData } = await supabase
          .from('users')
          .select('preferences')
          .eq('id', user.id)
          .single();

        if (userData?.preferences) {
          setPreferences(prev => ({
            ...prev,
            ...userData.preferences
          }));
        }
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const savePreferences = async () => {
    if (!user) return;
    
    setSaving(true);
    try {
      const { error } = await supabase
        .from('users')
        .update({ preferences })
        .eq('id', user.id);

      if (error) throw error;
      
      // Show success feedback
      setTimeout(() => setSaving(false), 1000);
    } catch (error) {
      console.error('Error saving preferences:', error);
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const handleDeleteAccount = async () => {
    // In a real app, this would delete all user data
    console.log('Delete account requested');
    setShowDeleteModal(false);
  };

  const handleExportData = () => {
    // In a real app, this would export user data
    const data = {
      user: user?.email,
      preferences,
      exported_at: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zorbtion-data-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setShowExportModal(false);
  };

  const testMicrophone = async () => {
    try {
      if (audioTest.isRecording) {
        // Stop recording logic would go here
        setAudioTest(prev => ({
          ...prev,
          isRecording: false,
          hasRecording: true
        }));
      } else {
        // Start recording logic would go here
        setAudioTest(prev => ({
          ...prev,
          isRecording: true
        }));
      }
    } catch (error) {
      console.error('Microphone test error:', error);
    }
  };

  const settingSections = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'audio', label: 'Audio & Voice', icon: Mic },
    { id: 'study', label: 'Study Settings', icon: Brain },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'privacy', label: 'Privacy & Data', icon: Shield },
    { id: 'account', label: 'Account', icon: SettingsIcon },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-700 border-t-[#00FFE5] mx-auto mb-4"></div>
            <SettingsIcon className="w-6 h-6 text-[#00FFE5] absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
          </div>
          <p className="text-gray-300 text-lg">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0A0C10] via-[#0F1419] to-[#0A0C10]">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Settings</h1>
          <p className="text-gray-300 text-lg">
            Customize your Zorbtion experience
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
            <Card>
              <CardContent className="p-0">
                <nav className="space-y-1">
                  {settingSections.map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      onClick={() => setActiveSection(id)}
                      className={`w-full flex items-center space-x-3 px-4 py-3 text-left transition-colors ${
                        activeSection === id
                          ? 'bg-[#00FFE5]/10 text-[#00FFE5] border-r-2 border-[#00FFE5]'
                          : 'text-gray-300 hover:text-white hover:bg-gray-700/50'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="font-medium">{label}</span>
                      <ChevronRight className="w-4 h-4 ml-auto" />
                    </button>
                  ))}
                </nav>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-6">
            {/* Profile Section */}
            {activeSection === 'profile' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <User className="w-5 h-5 text-[#00FFE5]" />
                    <span>Profile Information</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center space-x-6">
                    <div className="w-20 h-20 bg-gradient-to-br from-[#00FFE5] to-[#FF006E] rounded-full flex items-center justify-center">
                      <User className="w-10 h-10 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-white mb-1">
                        {user?.user_metadata?.full_name || 'User'}
                      </h3>
                      <p className="text-gray-400">{user?.email}</p>
                      <p className="text-sm text-gray-500 mt-1">
                        Member since {new Date(user?.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Display Name
                      </label>
                      <input
                        type="text"
                        value={user?.user_metadata?.full_name || ''}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#00FFE5] focus:border-transparent"
                        placeholder="Enter your name"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Email
                      </label>
                      <input
                        type="email"
                        value={user?.email || ''}
                        disabled
                        className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-gray-400 cursor-not-allowed"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Audio & Voice Section */}
            {activeSection === 'audio' && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Mic className="w-5 h-5 text-[#00FFE5]" />
                      <span>Audio & Voice Settings</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Microphone Test */}
                    <div className="p-4 bg-gray-700/50 rounded-lg">
                      <h4 className="font-medium text-white mb-3">Microphone Test</h4>
                      <div className="flex items-center space-x-4">
                        <Button
                          onClick={testMicrophone}
                          variant={audioTest.isRecording ? "secondary" : "primary"}
                          icon={audioTest.isRecording ? X : Mic}
                        >
                          {audioTest.isRecording ? 'Stop Recording' : 'Test Microphone'}
                        </Button>
                        
                        {audioTest.hasRecording && (
                          <Button
                            variant="outline"
                            icon={Volume2}
                            disabled={audioTest.isPlaying}
                          >
                            Play Recording
                          </Button>
                        )}
                      </div>
                      
                      {audioTest.isRecording && (
                        <div className="mt-3 flex items-center space-x-2 text-[#00FFE5]">
                          <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                          <span className="text-sm">Recording... Speak clearly into your microphone</span>
                        </div>
                      )}
                    </div>

                    {/* Audio Storage */}
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-white">Store Audio Recordings</h4>
                        <p className="text-sm text-gray-400">
                          Save your voice recordings for review and improvement
                        </p>
                      </div>
                      <button
                        onClick={() => setPreferences(prev => ({
                          ...prev,
                          audio_storage: !prev.audio_storage
                        }))}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          preferences.audio_storage ? 'bg-[#00FFE5]' : 'bg-gray-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            preferences.audio_storage ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Auto-play Audio */}
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-white">Auto-play Question Audio</h4>
                        <p className="text-sm text-gray-400">
                          Automatically play text-to-speech for questions
                        </p>
                      </div>
                      <button
                        onClick={() => setPreferences(prev => ({
                          ...prev,
                          study: { ...prev.study, auto_play_audio: !prev.study.auto_play_audio }
                        }))}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          preferences.study.auto_play_audio ? 'bg-[#00FFE5]' : 'bg-gray-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            preferences.study.auto_play_audio ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Study Settings Section */}
            {activeSection === 'study' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Brain className="w-5 h-5 text-[#00FFE5]" />
                    <span>Study Settings</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Daily Goal */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Daily Study Goal (cards)
                    </label>
                    <div className="flex items-center space-x-4">
                      <input
                        type="range"
                        min="10"
                        max="100"
                        step="5"
                        value={preferences.study.daily_goal}
                        onChange={(e) => setPreferences(prev => ({
                          ...prev,
                          study: { ...prev.study, daily_goal: parseInt(e.target.value) }
                        }))}
                        className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
                      />
                      <div className="w-16 text-center">
                        <span className="text-[#00FFE5] font-semibold">{preferences.study.daily_goal}</span>
                      </div>
                    </div>
                  </div>

                  {/* Session Length */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Default Session Length (minutes)
                    </label>
                    <div className="flex items-center space-x-4">
                      <input
                        type="range"
                        min="5"
                        max="60"
                        step="5"
                        value={preferences.study.session_length}
                        onChange={(e) => setPreferences(prev => ({
                          ...prev,
                          study: { ...prev.study, session_length: parseInt(e.target.value) }
                        }))}
                        className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
                      />
                      <div className="w-16 text-center">
                        <span className="text-[#00FFE5] font-semibold">{preferences.study.session_length}</span>
                      </div>
                    </div>
                  </div>

                  {/* Show Accuracy */}
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-white">Show Accuracy Percentage</h4>
                      <p className="text-sm text-gray-400">
                        Display your accuracy rate during study sessions
                      </p>
                    </div>
                    <button
                      onClick={() => setPreferences(prev => ({
                        ...prev,
                        study: { ...prev.study, show_accuracy: !prev.study.show_accuracy }
                      }))}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        preferences.study.show_accuracy ? 'bg-[#00FFE5]' : 'bg-gray-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          preferences.study.show_accuracy ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Notifications Section */}
            {activeSection === 'notifications' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Bell className="w-5 h-5 text-[#00FFE5]" />
                    <span>Notification Preferences</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-white">Study Reminders</h4>
                      <p className="text-sm text-gray-400">
                        Get notified when you have cards due for review
                      </p>
                    </div>
                    <button
                      onClick={() => setPreferences(prev => ({
                        ...prev,
                        notifications: { ...prev.notifications, study_reminders: !prev.notifications.study_reminders }
                      }))}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        preferences.notifications.study_reminders ? 'bg-[#00FFE5]' : 'bg-gray-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          preferences.notifications.study_reminders ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-white">Daily Goal Alerts</h4>
                      <p className="text-sm text-gray-400">
                        Receive notifications about your daily study progress
                      </p>
                    </div>
                    <button
                      onClick={() => setPreferences(prev => ({
                        ...prev,
                        notifications: { ...prev.notifications, daily_goals: !prev.notifications.daily_goals }
                      }))}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        preferences.notifications.daily_goals ? 'bg-[#00FFE5]' : 'bg-gray-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          preferences.notifications.daily_goals ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-white">Streak Alerts</h4>
                      <p className="text-sm text-gray-400">
                        Get motivated with streak milestone notifications
                      </p>
                    </div>
                    <button
                      onClick={() => setPreferences(prev => ({
                        ...prev,
                        notifications: { ...prev.notifications, streak_alerts: !prev.notifications.streak_alerts }
                      }))}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        preferences.notifications.streak_alerts ? 'bg-[#00FFE5]' : 'bg-gray-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          preferences.notifications.streak_alerts ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Appearance Section */}
            {activeSection === 'appearance' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Palette className="w-5 h-5 text-[#00FFE5]" />
                    <span>Appearance</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-3">
                      Theme
                    </label>
                    <div className="grid grid-cols-2 gap-4">
                      <button
                        onClick={() => setPreferences(prev => ({ ...prev, theme: 'dark' }))}
                        className={`p-4 rounded-lg border-2 transition-colors ${
                          preferences.theme === 'dark'
                            ? 'border-[#00FFE5] bg-[#00FFE5]/10'
                            : 'border-gray-600 hover:border-gray-500'
                        }`}
                      >
                        <div className="w-full h-16 bg-gray-900 rounded mb-2"></div>
                        <span className="text-white font-medium">Dark</span>
                      </button>
                      <button
                        onClick={() => setPreferences(prev => ({ ...prev, theme: 'light' }))}
                        className={`p-4 rounded-lg border-2 transition-colors ${
                          preferences.theme === 'light'
                            ? 'border-[#00FFE5] bg-[#00FFE5]/10'
                            : 'border-gray-600 hover:border-gray-500'
                        }`}
                      >
                        <div className="w-full h-16 bg-gray-100 rounded mb-2"></div>
                        <span className="text-white font-medium">Light</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Language
                    </label>
                    <select
                      value={preferences.language}
                      onChange={(e) => setPreferences(prev => ({ ...prev, language: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#00FFE5] focus:border-transparent"
                    >
                      <option value="en">English</option>
                      <option value="es">Español</option>
                      <option value="fr">Français</option>
                      <option value="de">Deutsch</option>
                      <option value="it">Italiano</option>
                      <option value="pt">Português</option>
                    </select>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Privacy & Data Section */}
            {activeSection === 'privacy' && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Shield className="w-5 h-5 text-[#00FFE5]" />
                      <span>Privacy & Data</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-white">Analytics</h4>
                        <p className="text-sm text-gray-400">
                          Help improve Zorbtion by sharing anonymous usage data
                        </p>
                      </div>
                      <button
                        onClick={() => setPreferences(prev => ({
                          ...prev,
                          privacy: { ...prev.privacy, analytics: !prev.privacy.analytics }
                        }))}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          preferences.privacy.analytics ? 'bg-[#00FFE5]' : 'bg-gray-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            preferences.privacy.analytics ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-white">Crash Reports</h4>
                        <p className="text-sm text-gray-400">
                          Automatically send crash reports to help fix bugs
                        </p>
                      </div>
                      <button
                        onClick={() => setPreferences(prev => ({
                          ...prev,
                          privacy: { ...prev.privacy, crash_reports: !prev.privacy.crash_reports }
                        }))}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          preferences.privacy.crash_reports ? 'bg-[#00FFE5]' : 'bg-gray-600'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            preferences.privacy.crash_reports ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Data Management</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Button
                      onClick={() => setShowExportModal(true)}
                      variant="outline"
                      icon={Download}
                      className="w-full justify-start"
                    >
                      Export My Data
                    </Button>
                    
                    <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                      <div className="flex items-start space-x-3">
                        <Info className="w-5 h-5 text-yellow-400 mt-0.5" />
                        <div>
                          <h4 className="font-medium text-yellow-400 mb-1">Data Retention</h4>
                          <p className="text-sm text-gray-300">
                            Your study data is stored securely and used only to improve your learning experience. 
                            Audio recordings are automatically deleted after 30 days unless you opt to keep them.
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Account Section */}
            {activeSection === 'account' && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <SettingsIcon className="w-5 h-5 text-[#00FFE5]" />
                      <span>Account Management</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Button
                        onClick={handleSignOut}
                        variant="outline"
                        icon={LogOut}
                        className="justify-start"
                      >
                        Sign Out
                      </Button>
                      
                      <Button
                        onClick={() => setShowExportModal(true)}
                        variant="outline"
                        icon={Download}
                        className="justify-start"
                      >
                        Export Data
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-red-500/20">
                  <CardHeader>
                    <CardTitle className="text-red-400">Danger Zone</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
                      <div className="flex items-start space-x-3">
                        <AlertTriangle className="w-5 h-5 text-red-400 mt-0.5" />
                        <div className="flex-1">
                          <h4 className="font-medium text-red-400 mb-1">Delete Account</h4>
                          <p className="text-sm text-gray-300 mb-4">
                            Permanently delete your account and all associated data. This action cannot be undone.
                          </p>
                          <Button
                            onClick={() => setShowDeleteModal(true)}
                            variant="secondary"
                            icon={Trash2}
                            size="sm"
                          >
                            Delete Account
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Save Button */}
            <div className="flex justify-end">
              <Button
                onClick={savePreferences}
                loading={saving}
                variant="primary"
                icon={saving ? undefined : Save}
                neonGlow
                size="lg"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </div>

        {/* Delete Account Modal */}
        <Modal
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          title="Delete Account"
          size="md"
        >
          <div className="space-y-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-8 h-8 text-red-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">
                Are you absolutely sure?
              </h3>
              <p className="text-gray-400">
                This will permanently delete your account, all your decks, study progress, and any stored data. 
                This action cannot be undone.
              </p>
            </div>
            
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
              <p className="text-sm text-red-400">
                Type <strong>DELETE</strong> to confirm:
              </p>
              <input
                type="text"
                className="w-full mt-2 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="Type DELETE here"
              />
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
                onClick={handleDeleteAccount}
                variant="secondary"
                className="flex-1"
              >
                Delete Account
              </Button>
            </div>
          </div>
        </Modal>

        {/* Export Data Modal */}
        <Modal
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          title="Export Your Data"
          size="md"
        >
          <div className="space-y-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-[#00FFE5]/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Download className="w-8 h-8 text-[#00FFE5]" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">
                Export Your Data
              </h3>
              <p className="text-gray-400">
                Download a copy of all your data including decks, cards, study progress, and settings.
              </p>
            </div>
            
            <div className="p-4 bg-[#00FFE5]/10 border border-[#00FFE5]/20 rounded-lg">
              <h4 className="font-medium text-[#00FFE5] mb-2">What's included:</h4>
              <ul className="text-sm text-gray-300 space-y-1">
                <li>• All your flashcard decks and cards</li>
                <li>• Study progress and statistics</li>
                <li>• User preferences and settings</li>
                <li>• Account information (excluding password)</li>
              </ul>
            </div>
            
            <div className="flex space-x-4">
              <Button
                onClick={() => setShowExportModal(false)}
                variant="ghost"
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleExportData}
                variant="primary"
                icon={Download}
                className="flex-1"
              >
                Download Data
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </div>
  );
};