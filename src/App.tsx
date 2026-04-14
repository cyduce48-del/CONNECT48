import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router';
import { Home, PenSquare, Users, UserCircle } from 'lucide-react';
import { cn } from './lib/utils';
import FeedPage from './pages/FeedPage';
import WritePage from './pages/WritePage';
import MembersPage from './pages/MembersPage';
import ProfilePage from './pages/ProfilePage';
import MemberDetailPage from './pages/MemberDetailPage';
import ChatPage from './pages/ChatPage';
import OnboardingPage from './pages/OnboardingPage';
import ReportPage from './pages/ReportPage';
import { LanguageSelector, TRANSLATIONS } from './components/LanguageSelector';
import { PWAInstallPrompt } from './components/PWAInstallPrompt';
import { Toast } from './components/ui/toast';
import { useStore } from './store';
import { GROUPS } from './lib/constants';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function BottomNav() {
  const location = useLocation();
  const { userProfile } = useStore();
  
  const isChatPage = location.pathname.startsWith('/chat/');
  
  if (!userProfile.isOnboarded || isChatPage) return null;
  
  const t = TRANSLATIONS[userProfile.language];
  const groupColor = GROUPS.find(g => g.name === userProfile.selectedGroup)?.color || '#ec4899';
  
  const navItems = [
    { path: '/', icon: Home, label: t.home },
    { path: '/write', icon: PenSquare, label: t.write },
    { path: '/members', icon: Users, label: t.members },
    { path: '/profile', icon: UserCircle, label: t.my },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t pb-safe z-50 shadow-[0_-1px_10px_rgba(0,0,0,0.05)]" style={{ borderColor: `${groupColor}20` }}>
      <div className="flex justify-around items-center h-16 max-w-2xl mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path || 
                          (item.path === '/members' && location.pathname.startsWith('/members/'));
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors active:scale-95 transform-gpu",
                isActive ? "text-theme-500" : "text-gray-400 hover:text-theme-300"
              )}
              style={isActive ? { color: groupColor } : {}}
            >
              <Icon className="w-6 h-6" strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default function App() {
  const { userProfile } = useStore();
  const location = useLocation();
  const selectedGroup = GROUPS.find(g => g.name === userProfile.selectedGroup);
  const palette = selectedGroup?.palette || GROUPS[0].palette;
  
  const isChatPage = location.pathname.startsWith('/chat/');
  const showBottomNav = userProfile.isOnboarded && !isChatPage;

  return (
    <>
      <ScrollToTop />
      <style>
        {`
          :root {
            --theme-50: ${palette[50]};
            --theme-100: ${palette[100]};
            --theme-200: ${palette[200]};
            --theme-300: ${palette[300]};
            --theme-400: ${palette[400]};
            --theme-500: ${palette[500]};
            --theme-600: ${palette[600]};
            --theme-900: ${palette[900]};
          }
        `}
      </style>
      <div className="h-[100dvh] w-full bg-theme-50/30 font-sans text-gray-900 overflow-hidden flex flex-col">
        <div className={cn(
          "w-full max-w-3xl mx-auto h-full bg-white shadow-sm relative flex flex-col overflow-hidden pt-safe",
          showBottomNav ? "pb-16 pb-safe" : "pb-0"
        )}>
          <div className="flex-1 flex flex-col min-h-0 relative">
            {!userProfile.isOnboarded ? (
              <OnboardingPage />
            ) : (
              <Routes>
                <Route path="/" element={<FeedPage />} />
                <Route path="/write" element={<WritePage />} />
                <Route path="/members" element={<MembersPage />} />
                <Route path="/members/:id" element={<MemberDetailPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/chat/:id" element={<ChatPage />} />
                <Route path="/report" element={<ReportPage />} />
              </Routes>
            )}
          </div>
          <BottomNav />
          <PWAInstallPrompt />
          <Toast />
        </div>
      </div>
    </>
  );
}
