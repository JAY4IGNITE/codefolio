'use client';

import { useState, useEffect } from 'react';
import LandingPage from './landing-page';
import Dashboard from './dashboard';

export default function HomeClient({ initialView = 'workspace' }: { initialView?: 'landing' | 'workspace' }) {
  const [view, setView] = useState<'landing' | 'workspace'>(initialView);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const v = params.get('view');
      if (v === 'workspace' || v === 'landing') {
        setView(v);
      }
    }
  }, []);

  const handleLaunchWorkspace = () => {
    setView('workspace');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('view', 'workspace');
      window.history.pushState({}, '', url);
    }
  };

  const handleBackToLanding = () => {
    setView('landing');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('view', 'landing');
      window.history.pushState({}, '', url);
    }
  };

  return (
    <>
      {view === 'landing' ? (
        <LandingPage onLaunchWorkspace={handleLaunchWorkspace} />
      ) : (
        <Dashboard onOpenShowcase={handleBackToLanding} />
      )}
    </>
  );
}
