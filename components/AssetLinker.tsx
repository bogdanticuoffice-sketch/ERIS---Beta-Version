
import React, { useState, useEffect } from 'react';
import { Briefcase, Link as LinkIcon, Check, Plus } from 'lucide-react';
import { getCases, addAssetToCase } from '../services/caseService';
import { Case, IntelligenceReport, APTProfile, IoC } from '../types';

interface AssetLinkerProps {
  type: 'intel' | 'apt' | 'ioc';
  data: IntelligenceReport | APTProfile | IoC;
}

const AssetLinker: React.FC<AssetLinkerProps> = ({ type, data }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [cases, setCases] = useState<Case[]>([]);
  const [linkedIds, setLinkedIds] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      const activeCases = getCases();
      setCases(activeCases);
      
      // Check which cases already have this asset
      const linked = activeCases.filter(c => {
        if (type === 'intel') return c.intelReports.some(r => r.title === data.title);
        if (type === 'apt') return c.aptProfiles.some(p => p.name === data.name);
        if (type === 'ioc') return c.iocs.some(i => i.value === data.value);
        return false;
      }).map(c => c.id);
      setLinkedIds(linked);
    }
  }, [isOpen, type, data]);

  const toggleLink = (caseId: string) => {
    if (linkedIds.includes(caseId)) return;
    addAssetToCase(caseId, { type, data });
    setLinkedIds([...linkedIds, caseId]);
  };

  return (
    <div className="relative">
      <button 
        onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen); }}
        className="p-1.5 rounded-lg bg-[#1F262E] text-[#6B7785] hover:text-[#F29200] transition-all flex items-center gap-1.5"
        title="Link to Case"
      >
        <LinkIcon size={14} />
      </button>

      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setIsOpen(false)}
            onKeyDown={(e) => e.key === 'Escape' && setIsOpen(false)}
            role="button"
            tabIndex={-1}
            aria-label="Close menu"
          />
          <div 
            className="absolute right-0 top-full mt-2 w-56 bg-[#1F262E] border border-[#161C22] rounded-xl shadow-2xl z-50 p-2 animate-in fade-in zoom-in-95 duration-100"
            role="menu"
            onKeyDown={(e) => {
              if (e.key === 'Escape') setIsOpen(false);
            }}
          >
            <div className="px-2 py-1.5 text-[10px] font-bold text-[#6B7785] uppercase tracking-widest border-b border-[#161C22] mb-1">
              Investigative Cases
            </div>
            <div className="max-h-48 overflow-y-auto custom-scrollbar">
              {cases.length === 0 ? (
                <div className="p-4 text-center text-[10px] text-[#6B7785] italic">No active cases found</div>
              ) : (
                cases.map(c => (
                  <button
                    key={c.id}
                    onClick={(e) => { e.stopPropagation(); toggleLink(c.id); }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleLink(c.id);
                      }
                    }}
                    className={`w-full text-left p-2 rounded-lg text-xs flex justify-between items-center transition-colors ${
                      linkedIds.includes(c.id) ? 'text-[#F29200]' : 'text-[#9BA7B4] hover:bg-[#161C22] hover:text-[#E6EDF3]'
                    }`}
                    role="menuitem"
                    aria-label={`Link to case ${c.title}`}
                  >
                    <span className="truncate">{c.title}</span>
                    {linkedIds.includes(c.id) ? <Check size={12} /> : <Plus size={12} />}
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AssetLinker;