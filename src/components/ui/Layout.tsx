import React from 'react';
import { Brain, Home, Library, Plus, BarChart3, Settings } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();

  const navItems = [
    { icon: Home, label: 'Home', path: '/app' },
    { icon: Library, label: 'Decks', path: '/app/decks' },
    { icon: Plus, label: 'Create', path: '/app/create' },
    { icon: BarChart3, label: 'Stats', path: '/app/stats' },
    { icon: Settings, label: 'Settings', path: '/app/settings' }
  ];

  return (
    <div className="min-h-screen bg-[#0A0C10] text-white">
      {/* Header */}
      <header className="bg-gray-900 border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/app" className="flex items-center space-x-2">
              <Brain className="w-8 h-8 text-[#00FFE5]" />
              <span className="text-xl font-bold bg-gradient-to-r from-[#00FFE5] to-[#FF006E] bg-clip-text text-transparent">
                Zorbtion
              </span>
            </Link>
            
            {/* Desktop Navigation */}
            <nav className="hidden md:flex space-x-8">
              {navItems.map(({ icon: Icon, label, path }) => (
                <Link
                  key={path}
                  to={path}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${
                    location.pathname === path
                      ? 'text-[#00FFE5] bg-gray-800'
                      : 'text-gray-300 hover:text-[#00FFE5] hover:bg-gray-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {children}
      </main>

      {/* Mobile Navigation */}
      <nav className="md:hidden bg-gray-900 border-t border-gray-800">
        <div className="flex justify-around items-center h-16">
          {navItems.map(({ icon: Icon, label, path }) => (
            <Link
              key={path}
              to={path}
              className={`flex flex-col items-center space-y-1 px-3 py-2 ${
                location.pathname === path
                  ? 'text-[#00FFE5]'
                  : 'text-gray-400 hover:text-[#00FFE5]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-xs">{label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
};