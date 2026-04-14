import React, { useState, useEffect } from 'react';
import { Download, X, Share, MoreVertical, PlusSquare } from 'lucide-react';
import { Button } from './ui/button';
import { useStore } from '../store';
import { TRANSLATIONS } from './LanguageSelector';

export function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const { userProfile } = useStore();
  const t = TRANSLATIONS[userProfile.language];

  useEffect(() => {
    // Check if already installed/standalone
    const isStandaloneMode = window.matchMedia('(display-mode: standalone)').matches || 
                             (window.navigator as any).standalone || 
                             document.referrer.includes('android-app://');
    setIsStandalone(isStandaloneMode);

    if (isStandaloneMode) return;

    // Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    // For iOS, show prompt after a short delay if not installed
    if (isIOSDevice) {
      const hasSeenPrompt = localStorage.getItem('hasSeenInstallPrompt');
      if (!hasSeenPrompt) {
        setTimeout(() => setShowPrompt(true), 3000);
      }
    }

    // For Android/Chrome
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      
      const hasSeenPrompt = localStorage.getItem('hasSeenInstallPrompt');
      if (!hasSeenPrompt) {
        setShowPrompt(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
        setShowPrompt(false);
      }
    }
  };

  const handleClose = () => {
    setShowPrompt(false);
    localStorage.setItem('hasSeenInstallPrompt', 'true');
  };

  if (!showPrompt || isStandalone) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 md:left-auto md:right-4 md:w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 p-5 z-50 animate-in slide-in-from-bottom-5 fade-in duration-300">
      <button 
        onClick={handleClose}
        className="absolute top-3 right-3 p-1.5 text-gray-400 hover:bg-gray-100 rounded-full transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
      
      <div className="flex flex-col space-y-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-xl bg-theme-50 flex items-center justify-center shrink-0 overflow-hidden shadow-sm border border-theme-100">
            <img src="/icon.png" alt="App Icon" className="w-full h-full object-cover" onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }} />
            <Download className="w-6 h-6 text-theme-500 absolute" style={{ zIndex: -1 }} />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 text-base">{t.pwaTitle}</h3>
            <p className="text-[11px] text-gray-500 font-medium">{t.pwaDesc}</p>
          </div>
        </div>
        
        <div className="bg-gray-50 rounded-xl p-3 space-y-3 border border-gray-100">
          {isIOS ? (
            <div className="space-y-2.5">
              <div className="flex items-center space-x-3 text-xs text-gray-700">
                <div className="w-6 h-6 rounded-lg bg-white shadow-sm flex items-center justify-center shrink-0">
                  <Share className="w-3.5 h-3.5 text-blue-500" />
                </div>
                <span>{t.pwaIosStep1}</span>
              </div>
              <div className="flex items-center space-x-3 text-xs text-gray-700">
                <div className="w-6 h-6 rounded-lg bg-white shadow-sm flex items-center justify-center shrink-0">
                  <PlusSquare className="w-3.5 h-3.5 text-gray-600" />
                </div>
                <span className="font-medium">{t.pwaIosStep2}</span>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-2.5">
                <div className="flex items-center space-x-3 text-xs text-gray-700">
                  <div className="w-6 h-6 rounded-lg bg-white shadow-sm flex items-center justify-center shrink-0">
                    <MoreVertical className="w-3.5 h-3.5 text-gray-600" />
                  </div>
                  <span>{t.pwaAndroidStep1}</span>
                </div>
                <div className="flex items-center space-x-3 text-xs text-gray-700">
                  <div className="w-6 h-6 rounded-lg bg-white shadow-sm flex items-center justify-center shrink-0">
                    <Download className="w-3.5 h-3.5 text-theme-500" />
                  </div>
                  <span className="font-medium">{t.pwaAndroidStep2}</span>
                </div>
              </div>
              
              {deferredPrompt && (
                <Button 
                  onClick={handleInstall}
                  className="w-full h-10 text-xs font-bold bg-theme-500 hover:bg-theme-600 text-white rounded-xl shadow-sm"
                >
                  {t.pwaInstall}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
