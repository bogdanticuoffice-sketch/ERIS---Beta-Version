
import React from 'react';
import { LayoutDashboard, Rss, ShieldAlert, FlaskConical, Settings, Terminal, Briefcase } from 'lucide-react';
import Logo from './Logo';
import { View } from '../types';

interface SidebarProps {
  currentView: View;
  setCurrentView: (view: View) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, setCurrentView }) => {
  const menuItems = [
    { id: View.DASHBOARD, icon: LayoutDashboard, label: 'Dashboard' },
    { id: View.INTEL_FEED, icon: Rss, label: 'Intelligence Feed' },
    { id: View.APT_TRACKER, icon: ShieldAlert, label: 'APT Tracker' },
    { id: View.IOC_LAB, icon: FlaskConical, label: 'IoC Lab' },
    { id: View.CASE_MANAGEMENT, icon: Briefcase, label: 'Case Management' },
    { id: View.SETTINGS, icon: Settings, label: 'Settings' },
  ];

  return (
    <div className="w-64 bg-[#1F262E] border-r border-[#161C22] flex flex-col h-screen sticky top-0">
      <div className="p-6 border-b border-[#161C22] flex items-center gap-3">
        <Logo size={28} />
        <div>
          <h1 className="text-lg font-bold tracking-tight text-[#E6EDF3]">ERIS</h1>
          <p className="text-[8px] text-[#6B7785] font-bold uppercase leading-tight tracking-tight">Event Reconnaissance and Intelligence System</p>
        </div>
      </div>
      
      <nav className="flex-1 p-4 space-y-1">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setCurrentView(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
              currentView === item.id 
                ? 'bg-[#F29200]/10 text-[#F29200] border border-[#F29200]/20 shadow-[0_0_15px_-3px_rgba(242,146,0,0.2)]' 
                : 'text-[#9BA7B4] hover:bg-[#161C22] hover:text-[#E6EDF3]'
            }`}
          >
            <item.icon size={20} strokeWidth={2} />
            <span className="font-medium">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-[#161C22]">
        <div className="bg-[#161C22] rounded-xl p-4 border border-[#161C22]">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 rounded-full bg-[#2EA043] animate-pulse" />
            <span className="text-xs text-[#9BA7B4] font-medium">SOC Connection Active</span>
          </div>
          <p className="text-[10px] text-[#6B7785] uppercase font-bold tracking-tighter">ERIS Node #442</p>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
