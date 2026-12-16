/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  GraduationCap,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  UserCircle,
  X,
} from 'lucide-react';
import { AuthView } from './components/AuthView';
import { DashboardView } from './components/DashboardView';
import { DiscoverView } from './components/DiscoverView';
import { LandingPage } from './components/LandingPage';
import { MessagesView } from './components/MessagesView';
import { OnboardingModal } from './components/OnboardingModal';
import { ProfileView } from './components/ProfileView';
import { RequestsView } from './components/RequestsView';
import { SessionsView } from './components/SessionsView';
import { SetupGuideView } from './components/SetupGuideView';
import { StudySyncProvider, useStudySync } from './context/StudySyncContext';
import { StudentProfile } from './types';

type ActiveWorkspacePage =
  | 'dashboard'
  | 'discover'
  | 'requests'
  | 'sessions'
  | 'messages'
  | 'profile'
  | 'setup';

function StudySyncAppContent() {
  const {
    currentUser,
    isSupabaseConnected,
    loading,
    matchRequests,
    notification,
    clearNotification,
    enterDemoMode,
    signOut,
  } = useStudySync();

  const [publicScreen, setPublicScreen] = useState<
    'auth' | 'landing' | 'setup'
  >('auth');
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'signup'>(
    'login'
  );
  const [activePage, setActivePage] =
    useState<ActiveWorkspacePage>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  // Track user ID changes so when a brand-new student registers (`student-...`),
  // we automatically present the 'Getting Started' onboarding modal.
  const previousUserIdRef = useRef<string | null>(currentUser?.id || null);

  useEffect(() => {
    const currentId = currentUser?.id || null;
    if (
      currentId &&
      currentId !== previousUserIdRef.current &&
      currentId.startsWith('student-')
    ) {
      setOnboardingOpen(true);
    }
    previousUserIdRef.current = currentId;
  }, [currentUser?.id]);

  // Cross-view handoff states (e.g., clicking "Schedule Session" on a PartnerCard)
  const [partnerForSession, setPartnerForSession] =
    useState<StudentProfile | null>(null);
  const [partnerForChat, setPartnerForChat] =
    useState<StudentProfile | null>(null);

  const handleOpenScheduleWithPartner = (partner: StudentProfile) => {
    setPartnerForSession(partner);
    setActivePage('sessions');
  };

  const handleOpenChatWithPartner = (partner: StudentProfile) => {
    setPartnerForChat(partner);
    setActivePage('messages');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F9FAFC] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="font-display text-xl font-bold text-[#1E1B4B]">
            Peer Study
          </div>
          <p className="text-xs text-slate-500">
            Loading peer study workspace...
          </p>
        </div>
      </div>
    );
  }

  // If user is not authenticated yet, show the Login / Sign Up page, Landing page, or Setup info
  if (!currentUser) {
    if (publicScreen === 'auth') {
      return (
        <AuthView
          initialMode={authInitialMode}
          onBackToLanding={() => setPublicScreen('landing')}
          onOpenSetupGuide={() => setPublicScreen('setup')}
        />
      );
    }

    if (publicScreen === 'setup') {
      return (
        <div className="min-h-screen bg-[#F9FAFC] p-6 sm:p-10">
          <div className="max-w-4xl mx-auto mb-6 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setPublicScreen('auth')}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              ← Back to Login & Sign Up
            </button>
            <button
              type="button"
              onClick={() => {
                enterDemoMode();
                setActivePage('dashboard');
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] rounded-lg cursor-pointer"
            >
              Launch Demo Student Dashboard
            </button>
          </div>
          <div className="max-w-4xl mx-auto">
            <SetupGuideView />
          </div>
        </div>
      );
    }

    return (
      <LandingPage
        isSupabaseConnected={isSupabaseConnected}
        onGetStarted={() => {
          setAuthInitialMode('login');
          setPublicScreen('auth');
        }}
        onEnterDemo={() => {
          enterDemoMode();
          setActivePage('dashboard');
        }}
        onOpenSetupGuide={() => setPublicScreen('setup')}
      />
    );
  }

  const incomingPendingCount = matchRequests.filter(
    (r) => r.receiver_id === currentUser.id && r.status === 'pending'
  ).length;

  const navItems: Array<{
    id: ActiveWorkspacePage;
    label: string;
    icon: React.FC<{ className?: string }>;
    count?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'discover', label: 'Discover Partners', icon: Compass },
    {
      id: 'requests',
      label: 'Study Requests',
      icon: Inbox,
      count: incomingPendingCount > 0 ? incomingPendingCount : undefined,
    },
    { id: 'sessions', label: 'Study Sessions', icon: Calendar },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'profile', label: 'My Profile', icon: UserCircle },
    { id: 'setup', label: 'Matching Logic', icon: BookOpen },
  ];

  const pageLabelMap: Record<ActiveWorkspacePage, string> = {
    dashboard: 'Student Overview',
    discover: 'Discover Study Partners',
    requests: 'Partner Requests',
    sessions: 'Study Sessions & Reviews',
    messages: 'Direct Messages',
    profile: 'Academic Profile',
    setup: 'Matching Algorithm & Verification',
  };

  return (
    <div className="min-h-screen bg-[#F9FAFC] text-[#0F172A] flex">
      {/* Getting Started Onboarding Modal */}
      <OnboardingModal
        isOpen={onboardingOpen}
        currentUser={currentUser}
        onClose={() => setOnboardingOpen(false)}
        onGoToProfile={() => setActivePage('profile')}
        onGoToDiscover={() => setActivePage('discover')}
      />

      {/* Desktop Sidebar Navigation */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-[#1E1B4B] text-white shrink-0 justify-between">
        <div>
          {/* Brand Header */}
          <div className="px-6 py-5 border-b border-white/10 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div>
              <div className="font-display text-lg font-bold tracking-tight leading-none">
                Peer Study
              </div>
              <p className="text-[11px] text-[#C4B5FD] mt-1">
                Learn Together. Grow Together.
              </p>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActivePage(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#6D5DF6] text-white font-semibold'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 tabular-nums">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Getting Started Modal Trigger in Sidebar */}
            <div className="pt-2 mt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setOnboardingOpen(true)}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-medium text-[#C4B5FD] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 shrink-0" />
                <span className="truncate">Getting Started Guide</span>
              </button>
            </div>
          </nav>
        </div>

        {/* User Footer in Sidebar */}
        <div className="p-4 border-t border-white/10 space-y-2.5">
          <div className="px-2">
            <div className="text-xs font-semibold text-white truncate">
              {currentUser.full_name}
            </div>
            <div className="text-[11px] text-slate-300 truncate mt-0.5">
              {currentUser.department} · {currentUser.academic_year}
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              setAuthInitialMode('login');
              setPublicScreen('auth');
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on Left | Primary Action on Right */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
            <div className="text-xs sm:text-sm text-slate-500 truncate">
              <span className="font-semibold text-[#1E1B4B]">Peer Study</span>
              <span className="mx-2 text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="text-slate-800 font-medium">
                {pageLabelMap[activePage]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setOnboardingOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#6D5DF6]" />
              <span>Getting Started</span>
            </button>
            <button
              type="button"
              onClick={() => setActivePage('discover')}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#6D5DF6] hover:bg-[#5B4BE5] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Find Study Partner
            </button>
          </div>
        </header>

        {/* Mobile Drawer Navigation */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#1E1B4B] text-white px-4 py-4 space-y-1 border-b border-slate-800">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActivePage(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-medium ${
                    isActive
                      ? 'bg-[#6D5DF6] text-white font-semibold'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-amber-400 text-slate-950">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setOnboardingOpen(true);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-medium text-[#C4B5FD] hover:bg-white/10"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Getting Started Guide</span>
            </button>
            <div className="pt-3 mt-2 border-t border-white/10 flex items-center justify-between px-2">
              <span className="text-xs text-slate-300 truncate">
                {currentUser.full_name}
              </span>
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  setPublicScreen('auth');
                }}
                className="text-xs font-semibold text-[#C4B5FD] hover:text-white"
              >
                Register / Switch User
              </button>
            </div>
          </div>
        )}

        {/* Friendly Toast / Notification Banner */}
        {notification && (
          <div className="max-w-7xl w-full mx-auto px-6 pt-4">
            <div
              className={`rounded-xl px-4 py-3 border flex items-center justify-between gap-4 text-xs font-medium ${
                notification.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : notification.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : 'bg-[#F3F0FF] border-[#6D5DF6]/30 text-[#1E1B4B]'
              }`}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{notification.message}</span>
              </div>
              <button
                type="button"
                onClick={clearNotification}
                className="text-slate-500 hover:text-slate-900 cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Active Workspace Page Viewport */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
          {activePage === 'dashboard' && (
            <DashboardView
              onNavigate={setActivePage}
              onOpenScheduleWithPartner={handleOpenScheduleWithPartner}
              onOpenChatWithPartner={handleOpenChatWithPartner}
              onOpenOnboarding={() => setOnboardingOpen(true)}
            />
          )}

          {activePage === 'discover' && (
            <DiscoverView
              onOpenScheduleWithPartner={handleOpenScheduleWithPartner}
              onOpenChatWithPartner={handleOpenChatWithPartner}
            />
          )}

          {activePage === 'requests' && (
            <RequestsView
              onOpenScheduleWithPartner={handleOpenScheduleWithPartner}
              onOpenChatWithPartner={handleOpenChatWithPartner}
              onGoToDiscover={() => setActivePage('discover')}
            />
          )}

          {activePage === 'sessions' && (
            <SessionsView
              preselectedPartner={partnerForSession}
              onClearPreselectedPartner={() => setPartnerForSession(null)}
            />
          )}

          {activePage === 'messages' && (
            <MessagesView
              initialPartner={partnerForChat}
              onGoToDiscover={() => setActivePage('discover')}
            />
          )}

          {activePage === 'profile' && <ProfileView />}

          {activePage === 'setup' && <SetupGuideView />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <StudySyncProvider>
      <StudySyncAppContent />
    </StudySyncProvider>
  );
}
