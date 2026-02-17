
import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import IntelFeed from './components/IntelFeed';
import APTTracker from './components/APTTracker';
import IoCLab from './components/IoCLab';
import CaseManagement from './components/CaseManagement';
import Settings from './components/Settings';
import Logo from './components/Logo';
import { View } from './types';
import { Shield, Bell, User } from 'lucide-react';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.DASHBOARD);

  const renderView = () => {
    switch (currentView) {
      case View.DASHBOARD: return <Dashboard />;
      case View.INTEL_FEED: return <IntelFeed />;
      case View.APT_TRACKER: return <APTTracker />;
      case View.IOC_LAB: return <IoCLab />;
      case View.CASE_MANAGEMENT: return <CaseManagement />;
      case View.SETTINGS: return <Settings />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#0F141A] font-sans text-[#E6EDF3]">
      <Sidebar currentView={currentView} setCurrentView={setCurrentView} />
      
      <main className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="h-16 border-b border-[#1F262E] bg-[#0F141A]/80 backdrop-blur-md sticky top-0 z-10 flex items-center justify-between px-8">
          <div className="flex items-center gap-4">
            <Logo size={32} />
            <div className="flex flex-col justify-center">
              <h1 className="text-xl font-bold text-[#E6EDF3] leading-none tracking-tight">ERIS</h1>
              <p className="text-[10px] text-[#E6EDF3]/80 font-medium uppercase tracking-tight">Event Reconnaissance and Intelligence System</p>
              <p className="text-[9px] text-[#6B7785] font-medium italic">Detect early. Understand faster.</p>
            </div>
            <div className="h-8 w-[1px] bg-[#1F262E] mx-2" />
            <div className="flex items-center gap-2 text-xs font-bold text-[#9BA7B4] uppercase tracking-widest">
              <Shield size={14} className="text-[#F29200]" />
              Infrastructure Safe
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="relative">
              <button 
                className="text-[#9BA7B4] hover:text-[#E6EDF3] transition-colors relative"
                aria-label="Notifications"
                title="View notifications"
              >
                <Bell size={20} />
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-[#D83A3A] rounded-full border-2 border-[#0F141A]" aria-hidden="true" />
              </button>
            </div>
            <div className="flex items-center gap-3 pl-6 border-l border-[#1F262E]">
              <div className="text-right">
                <p className="text-xs font-bold text-[#E6EDF3]">Admin Engineer</p>
                <p className="text-[10px] text-[#9BA7B4] font-bold uppercase">L3 Analyst</p>
              </div>
              <div className="w-8 h-8 rounded-full bg-[#F29200] flex items-center justify-center border border-[#1F262E] shadow-lg">
                <User size={16} className="text-[#E6EDF3]" />
              </div>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8 max-w-[1600px] mx-auto w-full">
          {renderView()}
        </div>
      </main>
    </div>
  );
};

export default App;
