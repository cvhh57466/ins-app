import React, { useState, useEffect } from 'react';
import { Sparkles, Palette, Smile, Loader2, Wand2 } from 'lucide-react';
import { auth } from './firebase';
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import CreateTab from './components/CreateTab';
import CommunityTab from './components/CommunityTab';
import ProfileTab from './components/ProfileTab';
import { t } from './lib/i18n';

export default function App() {
  const [activeTab, setActiveTab] = useState<'create' | 'community' | 'profile'>('create');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login error:', error);
    }
  };

  if (authLoading) {
    return (
      <div className="flex bg-transparent items-center justify-center min-h-[100dvh] max-w-md mx-auto text-indigo-950">
        <Loader2 className="w-10 h-10 animate-spin text-white" />
      </div>
    );
  }

  if (!user && !isGuest) {
    return (
      <div className="flex flex-col bg-white/30 backdrop-blur-md min-h-[100dvh] max-w-md mx-auto text-indigo-950 items-center justify-center p-8 shadow-2xl">
        <div className="w-28 h-28 bg-gradient-to-tr from-pink-400 via-purple-400 to-indigo-400 rounded-[2rem] flex items-center justify-center shadow-xl shadow-pink-500/20 mb-8 border-4 border-white animate-bounce-slow">
           <Wand2 className="w-14 h-14 text-white" strokeWidth={2.5} />
        </div>
        <h1 className="text-4xl font-bold tracking-tight mb-4 text-center text-white drop-shadow-md">
          {t('loginTitle')}
        </h1>
        <p className="text-white/90 text-center mb-12 text-lg font-medium leading-relaxed drop-shadow-sm" dangerouslySetInnerHTML={{ __html: t('loginSubtitle') }}></p>
        
        <button
          onClick={handleLogin}
          className="w-full bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-400 hover:to-purple-400 text-white font-bold text-xl py-5 rounded-[2rem] shadow-lg shadow-pink-500/30 transition-all active:scale-95 border-b-4 border-pink-700"
        >
          {t('loginButton')}
        </button>

        <button
          onClick={() => setIsGuest(true)}
          className="w-full mt-4 bg-white/80 backdrop-blur-sm text-indigo-700 hover:bg-white font-bold text-lg py-4 rounded-[2rem] border-4 border-white transition-all active:scale-95 shadow-md"
        >
          {t('guestButton')}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col bg-white/20 backdrop-blur-3xl h-[100dvh] max-w-md mx-auto overflow-hidden shadow-[0_0_40px_rgba(0,0,0,0.1)] border-x border-white/10">
      
      {/* Top App Bar */}
      <header className="shrink-0 px-6 py-4 bg-white/30 backdrop-blur-2xl z-10 border-b border-white/20 flex justify-center items-center h-16 shadow-sm">
        <h1 className="font-bold text-2xl tracking-wide text-white drop-shadow-md">
          ✨ {t('appTitle')}
        </h1>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto scroll-smooth bg-transparent hide-scrollbar">
        {activeTab === 'create' && <CreateTab user={user} />}
        {activeTab === 'community' && <CommunityTab user={user} />}
        {activeTab === 'profile' && <ProfileTab user={user} />}
      </main>

      {/* Bottom Navigation */}
      <nav className="shrink-0 w-full bg-white/80 backdrop-blur-2xl border-t border-white/40 pb-safe pt-2 px-8 flex justify-around items-center h-20 z-20 rounded-t-[2rem] shadow-[0_-10px_30px_rgba(0,0,0,0.1)]">
        <NavItem 
          icon={<GlobeIcon active={activeTab === 'community'} />} 
          isActive={activeTab === 'community'}
          label={t('tabExplore')}
          onClick={() => setActiveTab('community')} 
        />
        <NavItem 
          icon={<PaletteIcon active={activeTab === 'create'} />} 
          isActive={activeTab === 'create'}
          label={t('tabCreate')}
          onClick={() => setActiveTab('create')} 
          isCenter
        />
        <NavItem 
          icon={<SmileIcon active={activeTab === 'profile'} />} 
          isActive={activeTab === 'profile'}
          label={t('tabProfile')}
          onClick={() => setActiveTab('profile')} 
        />
      </nav>
    </div>
  );
}

function GlobeIcon({ active }: { active: boolean }) {
  return <Sparkles className={`w-7 h-7 ${active ? 'text-blue-500 fill-blue-500/20' : 'text-slate-400'}`} strokeWidth={active ? 2.5 : 2} />;
}

function PaletteIcon({ active }: { active: boolean }) {
  return <Palette className={`w-8 h-8 ${active ? 'text-pink-500 fill-pink-500/20' : 'text-slate-400'}`} strokeWidth={active ? 2.5 : 2} />;
}

function SmileIcon({ active }: { active: boolean }) {
  return <Smile className={`w-7 h-7 ${active ? 'text-purple-500 fill-purple-500/20' : 'text-slate-400'}`} strokeWidth={active ? 2.5 : 2} />;
}

function NavItem({ icon, label, isActive, isCenter, onClick }: { icon: React.ReactNode, label: string, isActive: boolean, isCenter?: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center justify-center transition-all ${
        isActive ? 'text-indigo-900 scale-110' : 'text-slate-400 hover:text-slate-500 scale-100'
      } ${isCenter ? '-mt-6' : ''}`}
    >
      <div className={`
        flex items-center justify-center rounded-[1.5rem]
        ${isCenter ? 'w-16 h-16 bg-white shadow-lg shadow-pink-500/20 border-4 border-amber-50' : 'w-12 h-12'}
        ${isCenter && isActive ? 'bg-pink-50 border-pink-100' : ''}
      `}>
        {icon}
      </div>
      <span className={`text-[11px] font-bold mt-1 ${isActive ? 'opacity-100' : 'opacity-0'} transition-opacity`}>{label}</span>
    </button>
  );
}
