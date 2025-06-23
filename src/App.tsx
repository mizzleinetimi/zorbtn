import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthWrapper } from './components/AuthWrapper';
import { Layout } from './components/ui/Layout';
import { Home } from './components/Home';
import { Decks } from './components/Decks';
import { CreateDeck } from './components/CreateDeck';
import { StudySession } from './components/StudySession';
import { Stats } from './components/Stats';
import { Settings } from './components/Settings';

function App() {
  return (
    <AuthWrapper>
      <Router>
        <Layout>
          <Routes>
            <Route path="/" element={<Navigate to="/app" replace />} />
            <Route path="/app" element={<Home />} />
            <Route path="/app/decks" element={<Decks />} />
            <Route path="/app/create" element={<CreateDeck />} />
            <Route path="/app/study/:deckId" element={<StudySession />} />
            <Route path="/app/stats" element={<Stats />} />
            <Route path="/app/settings" element={<Settings />} />
          </Routes>
        </Layout>
      </Router>
    </AuthWrapper>
  );
}

export default App;