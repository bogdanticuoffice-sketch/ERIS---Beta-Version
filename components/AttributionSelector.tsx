
import React, { useState, useEffect } from 'react';
import { UserCheck, ChevronDown, Check, ShieldAlert, X } from 'lucide-react';
import { saveAttribution, getAttributionsByAsset, removeAttribution, KNOWN_ACTORS } from '../services/attributionService';

interface AttributionSelectorProps {
  assetId: string;
  assetType: 'intel' | 'ioc';
  className?: string;
}

const AttributionSelector: React.FC<AttributionSelectorProps> = ({ assetId, assetType, className }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentAttributions, setCurrentAttributions] = useState<string[]>([]);

  useEffect(() => {
    const attrs = getAttributionsByAsset(assetId);
    setCurrentAttributions(attrs.map(a => a.aptName));
  }, [assetId]);

  const toggleAttribution = (aptName: string) => {
    if (currentAttributions.includes(aptName)) {
      removeAttribution(assetId, aptName);
      setCurrentAttributions(prev => prev.filter(n => n !== aptName));
    } else {
      saveAttribution({
        assetId,
        assetType,
        aptName,
        timestamp: new Date().toISOString()
      });
      setCurrentAttributions(prev => [...prev, aptName]);
    }
  };

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen); }}
        className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border transition-all text-[10px] font-bold uppercase tracking-widest ${
          currentAttributions.length > 0 
            ? 'bg-[#F29200]/10 border-[#F29200]/30 text-[#F29200]' 
            : 'bg-[#1F262E] border-[#161C22] text-[#9BA7B4] hover:text-[#E6EDF3]'
        }`}
      >
        <UserCheck size={12} />
        {currentAttributions.length > 0 ? `${currentAttributions.length} Attribution(s)` : 'Attribute Actor'}
        <ChevronDown size={10} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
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
            className="absolute right-0 top-full mt-2 w-52 bg-[#1F262E] border border-[#161C22] rounded-xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100"
            role="menu"
            onKeyDown={(e) => {
              if (e.key === 'Escape') setIsOpen(false);
            }}
          >
            <div className="p-2 border-b border-[#161C22] bg-[#161C22]/50 flex justify-between items-center">
              <span className="text-[9px] font-bold text-[#6B7785] uppercase tracking-widest flex items-center gap-1">
                <ShieldAlert size={10} /> Forensic Attribution
              </span>
              <button onClick={() => setIsOpen(false)} className="text-[#6B7785] hover:text-[#9BA7B4]">
                <X size={10} />
              </button>
            </div>
            <div className="max-h-60 overflow-y-auto custom-scrollbar p-1">
              {KNOWN_ACTORS.map(actor => (
                <button
                  key={actor}
                  onClick={(e) => { e.stopPropagation(); toggleAttribution(actor); }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleAttribution(actor);
                    }
                  }}
                  className={`w-full text-left p-2 rounded-lg text-[11px] flex justify-between items-center transition-colors mb-0.5 ${
                    currentAttributions.includes(actor) 
                      ? 'bg-[#F29200]/20 text-[#F29200]' 
                      : 'text-[#9BA7B4] hover:bg-[#161C22] hover:text-[#E6EDF3]'
                  }`}
                  role="menuitem"
                  aria-label={`Attribute to ${actor}`}
                  aria-checked={currentAttributions.includes(actor)}
                >
                  {actor}
                  {currentAttributions.includes(actor) && <Check size={12} />}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AttributionSelector;