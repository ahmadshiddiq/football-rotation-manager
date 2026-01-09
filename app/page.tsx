'use client';

import { useState, useEffect } from 'react';
import { SetupForm } from '@/components/SetupForm';
import { GameView } from '@/components/GameView';
import type { Session } from '@/lib/types';

const STORAGE_KEY = 'football-rotation-session';

export default function Home() {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load session from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setSession(parsed);
      }
    } catch (error) {
      console.error('Failed to load session:', error);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Save session to localStorage whenever it changes
  useEffect(() => {
    if (!isLoaded) return; // Don't save during initial load

    try {
      if (session) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (error) {
      console.error('Failed to save session:', error);
    }
  }, [session, isLoaded]);

  const handleReset = () => {
    setSession(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  // Show loading state briefly to prevent flash
  if (!isLoaded) {
    return (
      <main className="min-h-screen bg-gradient-to-b from-blue-50 to-green-50 p-4 md:p-8 flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-blue-50 to-green-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            ⚽ Football Rotation Manager
          </h1>
          <p className="text-gray-600">Fair play time distribution system</p>
        </header>

        {!session ? (
          <SetupForm onSessionCreate={setSession} />
        ) : (
          <GameView session={session} onSessionUpdate={setSession} onReset={handleReset} />
        )}
      </div>
    </main>
  );
}
