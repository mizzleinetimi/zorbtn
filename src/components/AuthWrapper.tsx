import React, { useState, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { Brain, Mail, Lock, UserPlus, LogIn, ArrowLeft } from 'lucide-react';
import { Button } from './ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { LandingPage } from './LandingPage';
import { supabase } from '../lib/supabase';

interface AuthWrapperProps {
  children: React.ReactNode;
}

export const AuthWrapper: React.FC<AuthWrapperProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAuthForm, setShowAuthForm] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Function to ensure user profile exists in public.users table
  const ensureUserProfile = async (user: User) => {
    // Add timeout to prevent hanging
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Profile check timeout')), 5000)
    );

    try {
      console.log('Ensuring user profile exists for:', user.id);
      
      // Check if user profile already exists
      const checkPromise = supabase
        .from('users')
        .select('id')
        .eq('id', user.id)
        .single();

      const { data: existingProfile, error: checkError } = await Promise.race([
        checkPromise,
        timeoutPromise
      ]) as any;

      if (checkError && checkError.code !== 'PGRST116') {
        // PGRST116 is "not found" error, which is expected for new users
        console.error('Error checking user profile:', checkError);
        return;
      }

      // If profile doesn't exist, create it
      if (!existingProfile) {
        console.log('Creating user profile...');
        const { error: insertError } = await supabase
          .from('users')
          .insert({
            id: user.id,
            email: user.email || '',
            full_name: user.user_metadata?.full_name || '',
          });

        if (insertError) {
          console.error('Error creating user profile:', insertError);
        } else {
          console.log('User profile created successfully');
        }
      } else {
        console.log('User profile already exists');
      }
    } catch (err) {
      console.error('Error ensuring user profile:', err);
    }
  };

  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        console.log('Initializing authentication...');
        
        // Get initial session with more graceful error handling
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error) {
          console.error('Session error:', error);
          // Don't treat session errors as fatal - user might just not be logged in
          if (mounted) {
            setUser(null);
            setLoading(false);
          }
          return;
        }

        console.log('Session check complete:', session ? 'User logged in' : 'No session');

        if (session?.user && mounted) {
          setUser(session.user);
          // Run profile check in background, don't block loading
          ensureUserProfile(session.user).catch(console.error);
        } else if (mounted) {
          setUser(null);
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        // Even if there's an error, we should still allow the app to continue
        // The user can still try to sign in manually
        if (mounted) {
          setUser(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth state changed:', event, session ? 'User present' : 'No user');
      
      if (!mounted) return;

      if (session?.user) {
        setUser(session.user);
        // Ensure user profile exists when user signs in or signs up (non-blocking)
        if (event === 'SIGNED_IN' || event === 'SIGNED_UP') {
          ensureUserProfile(session.user).catch(console.error);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setError(null);

    try {
      console.log('Attempting authentication:', authMode);
      
      if (authMode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
            },
          },
        });
        if (error) throw error;
        console.log('Signup successful');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        console.log('Signin successful');
      }
    } catch (err) {
      console.error('Authentication error:', err);
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setAuthLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0C10] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#00FFE5] mx-auto mb-4"></div>
          <p className="text-gray-300">Loading...</p>
          <p className="text-gray-500 text-sm mt-2">Checking authentication status</p>
        </div>
      </div>
    );
  }

  if (!user) {
    // Show landing page if user hasn't clicked "Get Started"
    if (!showAuthForm) {
      return <LandingPage onGetStarted={() => setShowAuthForm(true)} />;
    }

    // Show auth form
    return (
      <div className="min-h-screen bg-[#0A0C10] flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          {/* Back to Landing */}
          <Button
            variant="ghost"
            icon={ArrowLeft}
            onClick={() => setShowAuthForm(false)}
            className="mb-6"
          >
            Back to Home
          </Button>

          {/* Logo */}
          <div className="text-center mb-8">
            <Brain className="w-16 h-16 text-[#00FFE5] mx-auto mb-4" />
            <h1 className="text-4xl font-bold bg-gradient-to-r from-[#00FFE5] to-[#FF006E] bg-clip-text text-transparent">
              Zorbtion
            </h1>
            <p className="text-gray-300 mt-2">
              Voice-powered flashcards with AI
            </p>
          </div>

          {/* Auth Form */}
          <Card neonBorder>
            <CardHeader>
              <CardTitle className="text-center">
                {authMode === 'signin' ? 'Sign In' : 'Create Account'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {error && (
                <div className="mb-4 p-3 bg-red-900/20 border border-red-900/30 rounded-lg text-red-400 text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleAuth} className="space-y-4">
                {authMode === 'signup' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Full Name
                    </label>
                    <div className="relative">
                      <UserPlus className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#00FFE5] focus:border-transparent"
                        placeholder="Enter your full name"
                        required
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#00FFE5] focus:border-transparent"
                      placeholder="Enter your email"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#00FFE5] focus:border-transparent"
                      placeholder="Enter your password"
                      required
                      minLength={6}
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  loading={authLoading}
                  variant="primary"
                  size="lg"
                  className="w-full"
                  neonGlow
                  icon={authMode === 'signin' ? LogIn : UserPlus}
                >
                  {authMode === 'signin' ? 'Sign In' : 'Create Account'}
                </Button>
              </form>

              <div className="mt-6 text-center">
                <button
                  onClick={() => {
                    setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
                    setError(null);
                  }}
                  className="text-[#00FFE5] hover:text-[#00FFE5]/80 text-sm"
                >
                  {authMode === 'signin'
                    ? "Don't have an account? Sign up"
                    : 'Already have an account? Sign in'}
                </button>
              </div>
            </CardContent>
          </Card>

          {/* Features Preview */}
          <div className="mt-8 text-center">
            <h3 className="text-lg font-semibold text-white mb-4">Why Zorbtion?</h3>
            <div className="grid grid-cols-1 gap-3 text-sm text-gray-300">
              <div className="flex items-center justify-center space-x-2">
                <div className="w-2 h-2 bg-[#00FFE5] rounded-full"></div>
                <span>Voice-first studying - hands-free learning</span>
              </div>
              <div className="flex items-center justify-center space-x-2">
                <div className="w-2 h-2 bg-[#FF006E] rounded-full"></div>
                <span>AI-powered grading and feedback</span>
              </div>
              <div className="flex items-center justify-center space-x-2">
                <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                <span>Smart spaced repetition algorithm</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};