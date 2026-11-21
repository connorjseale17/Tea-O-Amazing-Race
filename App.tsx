import React, { useState, useEffect } from 'react';
import { User, Team, AnnouncementBanner } from './types';
import { IS_EVENT_CONCLUDED, SITE_ACCESS_PASSWORD_HASH, SITE_AUTH_STORAGE_KEY } from './constants';
import { formatParticipantName } from './utils/nameFormatter';
import { isValidAdminPasscode } from './utils/passwordHash';
import GlobalOfficeMap from './components/GlobalOfficeMap';
import DashboardStats from './components/DashboardStats';
import HostAdminPanel from './components/HostAdminPanel';
import ParticipantStepLogger from './components/ParticipantStepLogger';
import WeeklyPhotoChallenge from './components/WeeklyPhotoChallenge';
import TeamLeaderboardPage from './pages/TeamLeaderboardPage';
import IndividualLeaderboardPage from './pages/IndividualLeaderboardPage';
import WeeklyLeaderboardPage from './pages/WeeklyLeaderboardPage';
import FaqPage from './components/FaqPage';
import AnnouncementBannerView from './components/AnnouncementBannerView';
import EventConcludedPage from './components/EventConcludedPage';
import SitePasswordGate from './components/SitePasswordGate';
import HonorCodeModal from './components/HonorCodeModal';
import stepathonBanner from './image.png';
import { CloudOff, CloudLightning, RefreshCw, AlertTriangle, Loader2, Award, Trophy, LayoutDashboard, Calendar, HelpCircle, Lock, Footprints } from 'lucide-react';
import { api } from './api';

const App: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [announcement, setAnnouncement] = useState<AnnouncementBanner | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [hasAcceptedHonorCode, setHasAcceptedHonorCode] = useState<boolean>(false);
  const [isSiteUnlocked, setIsSiteUnlocked] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(SITE_AUTH_STORAGE_KEY) === SITE_ACCESS_PASSWORD_HASH;
  });

  const handleSiteUnlock = (asAdmin: boolean = false) => {
    localStorage.setItem(SITE_AUTH_STORAGE_KEY, SITE_ACCESS_PASSWORD_HASH);
    setIsSiteUnlocked(true);
    if (asAdmin) {
      setIsAdmin(true);
    }
  };

  const handleSiteLock = () => {
    localStorage.removeItem(SITE_AUTH_STORAGE_KEY);
    setIsSiteUnlocked(false);
    setIsAdmin(false);
    setHasAcceptedHonorCode(false);
  };
  
  const [isArchiveMode, setIsArchiveMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const hash = window.location.hash.toLowerCase();
    const search = window.location.search.toLowerCase();
    return search.includes('archive=true') || hash.includes('archive');
  });

  // Navigation State (GitHub Pages compatible Hash Routing)
  const [activeTab, setActiveTab] = useState<'dashboard' | 'weekly' | 'teams' | 'individuals' | 'faq'>(() => {
    const hash = window.location.hash.toLowerCase();
    if (hash.includes('weekly')) return 'weekly';
    if (hash.includes('teams')) return 'teams';
    if (hash.includes('individuals') || hash.includes('racers')) return 'individuals';
    if (!IS_EVENT_CONCLUDED && (hash.includes('faq') || hash.includes('guide'))) return 'faq';
    return IS_EVENT_CONCLUDED ? 'teams' : 'dashboard';
  });

  // Unit Preference (Miles vs Kilometers)
  const [distanceUnit, setDistanceUnit] = useState<'mi' | 'km'>(() => {
    const saved = localStorage.getItem('tea_o_distance_unit');
    return (saved === 'km' || saved === 'mi') ? saved : 'mi';
  });

  const handleToggleUnit = (unit: 'mi' | 'km') => {
    setDistanceUnit(unit);
    localStorage.setItem('tea_o_distance_unit', unit);
  };

  // Status State
  const [isOffline, setIsOffline] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'live' | 'local'>('connecting');
  const [isResetting, setIsResetting] = useState(false);

  // Derived State
  const totalSteps = users.reduce((acc, user) => acc + (Number(user.steps) || 0), 0);

  // Listen to hash / search changes for Archive Mode
  useEffect(() => {
    const handleUrlChange = () => {
      const hash = window.location.hash.toLowerCase();
      const search = window.location.search.toLowerCase();
      setIsArchiveMode(search.includes('archive=true') || hash.includes('archive'));
    };
    window.addEventListener('hashchange', handleUrlChange);
    window.addEventListener('popstate', handleUrlChange);
    return () => {
      window.removeEventListener('hashchange', handleUrlChange);
      window.removeEventListener('popstate', handleUrlChange);
    };
  }, []);

  // --- API INTEGRATION ---
  useEffect(() => {
    if (!isSiteUnlocked || (IS_EVENT_CONCLUDED && !isArchiveMode)) return;

    const unsubUsers = api.subscribeToUsers((data, isOnline) => {
       setUsers(data);
       if (isOnline) {
         setConnectionStatus('live');
         setIsOffline(false);
       } else {
         setConnectionStatus('local');
         setIsOffline(true);
       }
    });

    const unsubTeams = api.subscribeToTeams((teamData) => {
       setTeams(teamData);
    });

    const unsubAnnouncement = api.subscribeToAnnouncement((announcementData) => {
       setAnnouncement(announcementData);
    });

    return () => {
      unsubUsers();
      unsubTeams();
      unsubAnnouncement();
    };
  }, [isSiteUnlocked, isArchiveMode]);

  // Hash change routing for Multi-Page GitHub Pages support
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.toLowerCase();
      if (hash.includes('weekly')) setActiveTab('weekly');
      else if (hash.includes('teams')) setActiveTab('teams');
      else if (hash.includes('individuals') || hash.includes('racers')) setActiveTab('individuals');
      else if (!IS_EVENT_CONCLUDED && (hash.includes('faq') || hash.includes('guide'))) setActiveTab('faq');
      else setActiveTab(IS_EVENT_CONCLUDED ? 'teams' : 'dashboard');
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateToTab = (tab: 'dashboard' | 'weekly' | 'teams' | 'individuals' | 'faq') => {
    const safeTab = IS_EVENT_CONCLUDED && (tab === 'dashboard' || tab === 'faq') ? 'teams' : tab;
    setActiveTab(safeTab);
    if (IS_EVENT_CONCLUDED) {
      window.location.hash = `/archive/${safeTab}`;
      return;
    }
    if (safeTab === 'weekly') window.location.hash = '/weekly';
    else if (safeTab === 'teams') window.location.hash = '/teams';
    else if (safeTab === 'individuals') window.location.hash = '/individuals';
    else if (safeTab === 'faq') window.location.hash = '/faq';
    else window.location.hash = '/';
  };

  const handleJumpToStepLogger = () => {
    if (IS_EVENT_CONCLUDED) return;
    if (activeTab !== 'dashboard') {
      navigateToTab('dashboard');
    }
    setTimeout(() => {
      const el = document.getElementById('step-logger-section');
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 50);
  };

  // Handlers
  const handleRetryConnection = () => {
    setConnectionStatus('connecting');
    api.retryConnection();
  };

  const handleAddSteps = async (userId: string, steps: number, week: number, customDate?: string, bypassMaxLimit: boolean = false) => {
    if (IS_EVENT_CONCLUDED) return;
    const now = new Date();
    const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const entryDate = customDate ? customDate.substring(0, 10) : localToday;
    const submittedAt = now.toISOString();

    // Optimistic Update with Date Override Logic
    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        const currentHistory = Array.isArray(u.stepHistory) ? u.stepHistory : [];
        const historyWithoutSameDate = currentHistory.filter(e => e.date !== entryDate);
        const newHistory = [...historyWithoutSameDate, { amount: steps, date: entryDate, week, submittedAt }];
        
        const newTotal = newHistory.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
        const updatedWeekly: Record<string, number> = {};
        newHistory.forEach(e => {
          const wk = String(e.week || 1);
          updatedWeekly[wk] = (updatedWeekly[wk] || 0) + (Number(e.amount) || 0);
        });

        return { ...u, steps: newTotal, weeklySteps: updatedWeekly, stepHistory: newHistory };
      }
      return u;
    }));

    await api.addSteps(userId, steps, week, customDate, bypassMaxLimit);
  };

  const handleDeleteStep = async (userId: string, entryIndex: number) => {
     if (IS_EVENT_CONCLUDED) return;
     if (!isAdmin) return;
     if (!window.confirm("Delete this step entry?")) return;

     setUsers(prev => prev.map(u => {
        if (u.id === userId && u.stepHistory && u.stepHistory[entryIndex]) {
            const newHistory = u.stepHistory.filter((_, idx) => idx !== entryIndex);
            const newTotal = newHistory.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
            const updatedWeekly: Record<string, number> = {};
            newHistory.forEach(e => {
              const wk = String(e.week || 1);
              updatedWeekly[wk] = (updatedWeekly[wk] || 0) + (Number(e.amount) || 0);
            });

            return { ...u, steps: newTotal, weeklySteps: updatedWeekly, stepHistory: newHistory };
        }
        return u;
     }));

     await api.removeStepEntry(userId, entryIndex);
  };

  const handleAddTeam = async (name: string, color: string, iconId: string, location?: string, lat?: number, lng?: number) => {
    if (IS_EVENT_CONCLUDED) return null;
    return await api.addTeam(name, color, iconId, location, lat, lng);
  };

  const handleDeleteTeam = async (teamId: string) => {
    if (IS_EVENT_CONCLUDED) return;
    if (!window.confirm("Delete this team? Participants will remain but lose team association.")) return;
    await api.deleteTeam(teamId);
  };

  const handleAddParticipant = async (name: string, teamId: string, teamName: string, iconId: string) => {
    if (IS_EVENT_CONCLUDED) return;
    await api.addUser(formatParticipantName(name), teamName, iconId, teamId);
  };

  const handleRemoveParticipant = async (participantId: string) => {
    if (IS_EVENT_CONCLUDED) return;
    if (!window.confirm("Remove this participant?")) return;
    await api.deleteUser(participantId);
  };

  const handleUpdateAnnouncement = async (announcementData: AnnouncementBanner) => {
    if (IS_EVENT_CONCLUDED) return;
    await api.updateAnnouncement(announcementData);
  };

  const handleResetRace = async () => {
    if (IS_EVENT_CONCLUDED) return;
    const confirmation = window.prompt("DANGER: This will permanently delete ALL teams, racers, and step data.\n\nEnter Admin Password to confirm:");
    
    if (confirmation && isValidAdminPasscode(confirmation)) {
        setIsResetting(true);
        try {
            await api.resetRace();
            localStorage.removeItem('stepathon_v3_milestones');
            setUsers([]);
            setTeams([]);
            setTimeout(() => {
                window.location.reload(); 
            }, 500);
        } catch(e) {
            alert("Reset failed. Check console.");
            setIsResetting(false);
        }
    }
  };

  const handleOpenArchiveLeaderboards = () => {
    setIsArchiveMode(true);
    setActiveTab('teams');
    window.location.hash = '/archive/teams';
  };

  if (!isSiteUnlocked) {
    return <SitePasswordGate onUnlock={handleSiteUnlock} />;
  }

  // If event has concluded and archive mode is not explicitly requested, display the Close-Out Screen
  if (IS_EVENT_CONCLUDED && !isArchiveMode) {
    return <EventConcludedPage onAdminUnlock={handleOpenArchiveLeaderboards} />;
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-gray-900 p-4 md:p-8 pb-32 font-sans">
      {!IS_EVENT_CONCLUDED && !hasAcceptedHonorCode && (
        <HonorCodeModal onAccept={() => setHasAcceptedHonorCode(true)} />
      )}
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Read-Only Archive Mode Banner */}
        {IS_EVENT_CONCLUDED && isArchiveMode && (
          <div className="bg-amber-500 text-white px-4 py-2.5 rounded-2xl text-xs font-bold flex flex-col sm:flex-row items-center justify-between gap-2 shadow-sm">
            <div className="flex items-center gap-2">
              <span>🔒 Read-Only Archive Leaderboards (1st FY27 Global Stepathon Concluded — Step logging & edits are closed)</span>
            </div>
            <button
              onClick={() => {
                window.location.hash = '';
                window.location.search = '';
                setIsArchiveMode(false);
              }}
              className="bg-white/20 hover:bg-white/30 text-white px-3.5 py-1.5 rounded-xl transition-all shrink-0 cursor-pointer"
            >
              Return to Close-Out Screen
            </button>
          </div>
        )}
        
        {/* Connection Error Toast */}
        {isOffline && (
          <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-gray-800 text-white px-6 py-3 rounded-full shadow-xl flex items-center gap-2 animate-bounce-in border border-gray-700">
             <CloudOff size={20} className="text-gray-400" />
             <span className="text-sm">Offline Mode</span>
             <button 
                onClick={handleRetryConnection}
                className="ml-2 bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded text-xs font-bold transition-colors flex items-center gap-1"
             >
                <RefreshCw size={12} /> RETRY
             </button>
          </div>
        )}

        {/* Top Hero Banner & Integrated Header Card */}
        <header className="bg-white rounded-3xl shadow-md border border-gray-100 overflow-hidden">
          {/* Official Step-a-Thon Panoramic Hero Artwork */}
          <div className="relative w-full bg-gradient-to-r from-indigo-900 via-blue-800 to-purple-900">
            <img
              src={stepathonBanner}
              alt="Step-a-Thon: Step Together, Thrive Together"
              className="w-full h-auto block object-cover"
            />
          </div>

          {/* Integrated Event Info & Controls Bar */}
          <div className="p-5 md:px-7 md:py-5 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white border-t border-gray-100">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 flex-wrap">
              <div>
                <h1 className="text-xl md:text-2xl font-extrabold tracking-tight flex items-center gap-1.5">
                  <span className="text-[#4285F4]">1st</span>{" "}
                  <span className="text-[#EA4335]">FY27</span>{" "}
                  <span className="text-[#FBBC05]">Global</span>{" "}
                  <span className="text-[#34A853]">Stepathon</span>
                </h1>
                <p className="text-gray-500 mt-0.5 font-bold text-[11px] uppercase tracking-wider">
                  Inclusion & Diversity + Care • October 19 – November 20, 2026
                </p>
              </div>

              {IS_EVENT_CONCLUDED ? (
                <div className="inline-flex flex-wrap items-center gap-2 text-xs font-bold text-gray-600 bg-gray-50 px-3.5 py-1.5 rounded-full border border-gray-100">
                  <span>👟 160.6M Steps Logged</span>
                  <span className="text-gray-300">•</span>
                  <span>🌍 964 Participants</span>
                  <span className="text-gray-300">•</span>
                  <span>🔒 Read-Only Archive</span>
                </div>
              ) : (
                <div className="inline-flex flex-wrap items-center gap-2 text-xs font-bold text-gray-600 bg-gray-50 px-3.5 py-1.5 rounded-full border border-gray-100">
                  <span>🌍 10+ Countries</span>
                  <span className="text-gray-300">•</span>
                  <span>🏆 39+ Teams</span>
                  <span className="text-gray-300">•</span>
                  <span>👟 135+ Participants</span>
                </div>
              )}
            </div>
            
            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-between lg:justify-end">
              {/* Quick Jump CTA: Log My Steps (hidden when event concluded) */}
              {!IS_EVENT_CONCLUDED && (
                <button
                  type="button"
                  onClick={handleJumpToStepLogger}
                  className="bg-[#4285F4] hover:bg-blue-600 text-white px-4 py-2 rounded-2xl text-xs font-extrabold transition-all shadow-sm hover:shadow-md flex items-center gap-1.5 cursor-pointer"
                >
                  <Footprints size={14} /> Log My Steps
                </button>
              )}

              {/* Unit Preference Toggle (Miles vs Kilometers) */}
              <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-2xl border border-gray-200">
                <button
                  onClick={() => handleToggleUnit('mi')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    distanceUnit === 'mi'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-800'
                  }`}
                >
                  Miles (mi)
                </button>
                <button
                  onClick={() => handleToggleUnit('km')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    distanceUnit === 'km'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-800'
                  }`}
                >
                  Kilometers (km)
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                {/* Status Badge */}
                {connectionStatus === 'live' && (
                  <div className="flex items-center gap-2 bg-green-50 px-3.5 py-2 rounded-full border border-green-100 transition-colors">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
                    </span>
                    <span className="text-xs font-bold text-[#34A853]">LIVE SYNC</span>
                  </div>
                )}
                
                {connectionStatus === 'local' && (
                  <div className="flex items-center gap-2 bg-gray-100 px-3.5 py-2 rounded-full border border-gray-200 transition-colors">
                    <CloudOff size={15} className="text-gray-500" />
                    <span className="text-xs font-bold text-gray-500">OFFLINE</span>
                  </div>
                )}

                {connectionStatus === 'connecting' && (
                  <div className="flex items-center gap-2 bg-blue-50 px-3.5 py-2 rounded-full border border-blue-100 transition-colors">
                    <CloudLightning size={15} className="text-blue-500 animate-pulse" />
                    <span className="text-xs font-bold text-blue-500">CONNECTING...</span>
                  </div>
                )}

                {/* Lock Site Button */}
                <button
                  onClick={handleSiteLock}
                  title="Lock site"
                  className="p-2.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors border border-gray-200 cursor-pointer"
                >
                  <Lock size={16} />
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* EVENT ANNOUNCEMENT BANNER */}
        {!IS_EVENT_CONCLUDED && <AnnouncementBannerView announcement={announcement} />}

        {/* MULTI-PAGE NAVIGATION TABS (Compact 2-Col Grid on Mobile, Flex Row on Desktop) */}
        <nav className="grid grid-cols-2 sm:flex sm:flex-row bg-white p-2 rounded-2xl border border-gray-100 shadow-sm gap-2">
          {!IS_EVENT_CONCLUDED && (
            <button
              onClick={() => navigateToTab('dashboard')}
              className={`col-span-2 sm:flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-[#4285F4] text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <LayoutDashboard size={18} /> Race Dashboard
            </button>
          )}

          <button
            onClick={() => navigateToTab('teams')}
            className={`sm:flex-1 flex items-center justify-center gap-2 py-3 px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'teams'
                ? 'bg-[#4285F4] text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
            }`}
          >
            <Award size={18} /> Team Leaderboard
          </button>

          <button
            onClick={() => navigateToTab('individuals')}
            className={`sm:flex-1 flex items-center justify-center gap-2 py-3 px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'individuals'
                ? 'bg-[#4285F4] text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
            }`}
          >
            <Trophy size={18} /> Individual Leaderboard
          </button>

          <button
            onClick={() => navigateToTab('weekly')}
            className={`${IS_EVENT_CONCLUDED ? 'col-span-2 sm:col-span-1' : ''} sm:flex-1 flex items-center justify-center gap-2 py-3 px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'weekly'
                ? 'bg-[#4285F4] text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
            }`}
          >
            <Calendar size={18} /> Weekly Leaderboard
          </button>

          {!IS_EVENT_CONCLUDED && (
            <button
              onClick={() => navigateToTab('faq')}
              className={`sm:flex-1 flex items-center justify-center gap-2 py-3 px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeTab === 'faq'
                  ? 'bg-[#4285F4] text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <HelpCircle size={18} /> FAQ & Guide
            </button>
          )}
        </nav>

        {/* TAB 1: RACE DASHBOARD (Disabled when event concluded — read-only archive shows leaderboards only) */}
        {!IS_EVENT_CONCLUDED && activeTab === 'dashboard' && (
          <div className="space-y-8 animate-fade-in">
            {/* Stats Dashboard */}
            <DashboardStats
              totalSteps={totalSteps}
              activeUserCount={users.length}
              teamCount={teams.length}
              distanceUnit={distanceUnit}
            />

            {/* 35M Global Step Goal Progress Bar */}
            <GlobalOfficeMap teams={teams} users={users} distanceUnit={distanceUnit} />

            {/* Weekly Photo Challenge (Auto-refreshing current week only) */}
            <WeeklyPhotoChallenge />

            {/* Participant Step Logger */}
            <ParticipantStepLogger
              users={users}
              teams={teams}
              onAddSteps={handleAddSteps}
              onDeleteStep={handleDeleteStep}
              distanceUnit={distanceUnit}
              isAdmin={isAdmin}
            />

            {/* Host & Admin Panel (Placed at bottom so steppers aren't greeted by an admin login bar first) */}
            <HostAdminPanel
              teams={teams}
              users={users}
              announcement={announcement}
              onAddTeam={handleAddTeam}
              onDeleteTeam={handleDeleteTeam}
              onAddParticipant={handleAddParticipant}
              onRemoveParticipant={handleRemoveParticipant}
              onAddSteps={handleAddSteps}
              onHealData={api.healAllRacerData}
              onUpdateAnnouncement={handleUpdateAnnouncement}
              isAdmin={isAdmin}
              setIsAdmin={setIsAdmin}
            />
          </div>
        )}

        {/* TAB 2: WEEKLY LEADERBOARD PAGE */}
        {activeTab === 'weekly' && (
          <WeeklyLeaderboardPage users={users} teams={teams} distanceUnit={distanceUnit} />
        )}

        {/* TAB 3: TEAM LEADERBOARD PAGE */}
        {activeTab === 'teams' && (
          <TeamLeaderboardPage teams={teams} users={users} distanceUnit={distanceUnit} />
        )}

        {/* TAB 4: INDIVIDUAL LEADERBOARD PAGE */}
        {activeTab === 'individuals' && (
          <IndividualLeaderboardPage users={users} teams={teams} distanceUnit={distanceUnit} />
        )}

        {/* TAB 5: FAQ & GUIDE PAGE */}
        {!IS_EVENT_CONCLUDED && activeTab === 'faq' && (
          <FaqPage />
        )}

        <footer className="text-center text-gray-400 text-sm pt-12 pb-8 space-y-3">
           <div className="flex items-center justify-center gap-2 text-xs font-semibold text-gray-500">
             <span>Spotted a bug or have an idea?</span>
             <a
               href="https://forms.office.com/r/Zg03YymPPq"
               target="_blank"
               rel="noopener noreferrer"
               className="text-[#4285F4] hover:text-blue-700 underline font-bold transition-colors inline-flex items-center gap-1"
             >
               ✨ Help us improve the site
             </a>
           </div>

           <p className="font-medium text-gray-500 text-xs">© 2026 Inclusion & Diversity + Care • Stepathon</p>
           
           {/* Danger Zone (Only visible when Host Admin is unlocked AND event is active) */}
           {!IS_EVENT_CONCLUDED && isAdmin && (
             <button 
               onClick={handleResetRace}
               disabled={isResetting}
               className="text-red-400 hover:text-red-600 hover:bg-red-50 px-3 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 mx-auto transition-colors disabled:opacity-50 disabled:cursor-wait"
             >
               {isResetting ? <Loader2 size={12} className="animate-spin" /> : <AlertTriangle size={12} />}
               {isResetting ? 'Wiping Data...' : 'Admin Reset'}
             </button>
           )}
        </footer>

        {/* FLOATING FEEDBACK PILL (Option 1 - Bottom Right) */}
        <aside aria-label="Feedback link" className="fixed bottom-6 right-6 z-40">
          <a
            href="https://forms.office.com/r/Zg03YymPPq"
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-2.5 bg-white/95 backdrop-blur-md text-gray-800 hover:text-[#4285F4] border border-gray-200/90 hover:border-blue-300 px-4 py-2.5 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105 active:scale-95 text-xs font-bold"
            title="Help us improve the Stepathon site! (Feedback & Bug Reports)"
          >
            <span className="w-6 h-6 rounded-full bg-blue-50 text-[#4285F4] group-hover:bg-[#4285F4] group-hover:text-white flex items-center justify-center transition-colors text-xs shadow-xs">
              ✨
            </span>
            <span className="hidden sm:inline font-bold">Help improve the site</span>
            <span className="sm:hidden font-bold">Feedback</span>
          </a>
        </aside>
      </div>
    </div>
  );
};

export default App;