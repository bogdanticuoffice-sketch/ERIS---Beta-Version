
import React, { useState, useRef } from 'react';
import { Search, Loader2, Globe, FileText, ChevronRight, Filter, Building2, Flag, Clock, MessageSquare, Terminal, Volume2, Square } from 'lucide-react';
import { searchIntelligence, generateAudioBriefing, decodeBase64, decodeAudioData } from '../services/geminiService';
import { searchIntelligenceFromOSINT } from '../services/osintService';
import { SearchFilters } from '../types';
import AttributionSelector from './AttributionSelector';

const COUNTRIES = [
  'Global', 'USA', 'China', 'Russia', 'UK', 'Germany', 'North Korea', 'Iran', 'Israel', 'Ukraine', 'Brazil', 'India'
];

const INDUSTRIES = [
  'All Sectors', 'Finance', 'Healthcare', 'Energy', 'Government', 'Defense', 'Tech', 'Retail', 'Education', 'Critical Infrastructure'
];

const IntelFeed: React.FC = () => {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<SearchFilters>({ country: 'Global', industry: 'All Sectors' });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ text: string; sources: any[] } | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    
    setLoading(true);
    setResult(null);
    const activeFilters = {
      country: filters.country === 'Global' ? undefined : filters.country,
      industry: filters.industry === 'All Sectors' ? undefined : filters.industry,
    };
    
    // Try Gemini first, fallback to OSINT if no API key
    const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY || "";
    const intel = apiKey
      ? await searchIntelligence(query, activeFilters).catch(() => searchIntelligenceFromOSINT(query, activeFilters))
      : await searchIntelligenceFromOSINT(query, activeFilters);
    setResult(intel);
    setLoading(false);
  };

  const stopAudio = () => {
    if (sourceNodeRef.current) {
      sourceNodeRef.current.stop();
      sourceNodeRef.current = null;
    }
    setIsPlaying(false);
  };

  const handleAudioBrief = async () => {
    if (!result?.text) return;
    if (isPlaying) {
      stopAudio();
      return;
    }

    setAudioLoading(true);
    try {
      const audioData = await generateAudioBriefing(result.text);
      if (audioData) {
        if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        
        const decoded = decodeBase64(audioData);
        const buffer = await decodeAudioData(decoded, audioContextRef.current, 24000, 1);
        
        const source = audioContextRef.current.createBufferSource();
        source.buffer = buffer;
        source.connect(audioContextRef.current.destination);
        source.onended = () => setIsPlaying(false);
        
        sourceNodeRef.current = source;
        source.start(0);
        setIsPlaying(true);
      }
    } catch (error) {
      console.error("Audio briefing failed", error);
    } finally {
      setAudioLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      <div className="text-center space-y-3 mb-8">
        <h2 className="text-3xl font-bold text-[#E6EDF3] tracking-tight">OSINT Global Retrieval</h2>
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-[#6B7785] text-[10px] font-bold uppercase tracking-tighter">
              <Building2 size={12} className="text-[#1F6FEB]" /> Agencies
            </div>
            <div className="flex items-center gap-1.5 text-[#6B7785] text-[10px] font-bold uppercase tracking-tighter">
              <MessageSquare size={12} className="text-[#F29200]" /> Forums
            </div>
            <div className="flex items-center gap-1.5 text-[#6B7785] text-[10px] font-bold uppercase tracking-tighter">
              <Terminal size={12} className="text-[#2EA043]" /> Commits
            </div>
          </div>
          <div className="flex items-center gap-2 bg-[#161C22] px-3 py-1 rounded-full border border-[#1F262E]">
            <Clock size={12} className="text-[#F29200]" />
            <p className="text-[#9BA7B4] text-[11px]">Strictly <span className="text-[#F29200] font-bold underline">24-hour window</span> OSINT aggregation</p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <form onSubmit={handleSearch} className="relative group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="text-[#6B7785] group-focus-within:text-[#F29200] transition-colors" size={20} />
          </div>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search keywords, TTPs, or actors via broad OSINT scan..."
            className="w-full bg-[#161C22] border border-[#1F262E] rounded-2xl py-4 pl-12 pr-32 text-[#E6EDF3] placeholder:text-[#6B7785] focus:outline-none focus:ring-2 focus:ring-[#F29200]/50 focus:border-[#F29200] transition-all shadow-2xl"
          />
          <div className="absolute right-3 top-2 bottom-2 flex gap-2">
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className={`px-3 rounded-xl border transition-all flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest ${
                showFilters 
                ? 'bg-[#F29200]/20 border-[#F29200] text-[#F29200]' 
                : 'bg-[#1F262E] border-[#161C22] text-[#9BA7B4] hover:text-[#E6EDF3]'
              }`}
            >
              <Filter size={14} />
              {showFilters ? 'Hide' : 'Target'}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-[#F29200] hover:bg-[#EE7F00] text-[#E6EDF3] px-6 rounded-xl font-bold text-xs uppercase tracking-widest transition-all disabled:opacity-50 flex items-center gap-2 shadow-[0_0_15px_-3px_rgba(242,146,0,0.4)]"
            >
              {loading ? <Loader2 className="animate-spin" size={18} /> : 'Scan Web'}
            </button>
          </div>
        </form>

        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5 bg-[#161C22]/50 border border-[#1F262E] rounded-2xl animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-[#6B7785] uppercase tracking-widest flex items-center gap-2">
                <Flag size={12} className="text-[#F29200]" />
                Regional Intelligence
              </label>
              <select
                value={filters.country}
                onChange={(e) => setFilters({ ...filters, country: e.target.value })}
                className="w-full bg-[#0F141A] border border-[#1F262E] rounded-lg py-2 px-3 text-sm text-[#9BA7B4] focus:outline-none focus:ring-1 focus:ring-[#F29200]"
              >
                {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-[#6B7785] uppercase tracking-widest flex items-center gap-2">
                <Building2 size={12} className="text-[#F29200]" />
                Sectorial Focus
              </label>
              <select
                value={filters.industry}
                onChange={(e) => setFilters({ ...filters, industry: e.target.value })}
                className="w-full bg-[#0F141A] border border-[#1F262E] rounded-lg py-2 px-3 text-sm text-[#9BA7B4] focus:outline-none focus:ring-1 focus:ring-[#F29200]"
              >
                {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
              </select>
            </div>
          </div>
        )}
      </div>

      {result && (
        <div className="bg-[#161C22] border border-[#1F262E] rounded-3xl overflow-hidden animate-in fade-in zoom-in duration-300 mt-8 shadow-2xl">
          <div className="p-8 space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-[#F29200] text-xs font-bold uppercase tracking-widest">
                  <Globe size={14} />
                  Aggregated Analyst Brief
                </div>
                <AttributionSelector assetId={query} assetType="intel" />
                <button 
                  onClick={handleAudioBrief}
                  disabled={audioLoading}
                  className={`flex items-center gap-2 px-3 py-1 rounded-lg border transition-all text-[10px] font-bold uppercase tracking-widest ${
                    isPlaying 
                    ? 'bg-[#D83A3A]/10 border-[#D83A3A]/30 text-[#D83A3A]' 
                    : 'bg-[#1F6FEB]/10 border-[#1F6FEB]/30 text-[#1F6FEB] hover:bg-[#1F6FEB]/20'
                  }`}
                >
                  {audioLoading ? <Loader2 size={12} className="animate-spin" /> : isPlaying ? <Square size={12} /> : <Volume2 size={12} />}
                  {isPlaying ? 'Stop Briefing' : 'Audio Brief'}
                </button>
              </div>
              <div className="flex gap-2">
                <span className="text-[9px] bg-[#F29200]/10 text-[#F29200] px-2 py-1 rounded border border-[#F29200]/20 font-bold uppercase tracking-widest">Web Scan: 24h</span>
              </div>
            </div>
            
            <div className="prose prose-invert max-w-none text-[#9BA7B4] leading-relaxed whitespace-pre-wrap text-sm border-l-2 border-[#1F262E] pl-6">
              {result.text}
            </div>

            {result.sources.length > 0 && (
              <div className="pt-8 border-t border-[#1F262E] space-y-4">
                <h4 className="text-[11px] font-bold text-[#6B7785] uppercase tracking-widest flex items-center gap-2">
                  <FileText size={16} className="text-[#6B7785]" />
                  Origin Documents (OSINT Chain)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {result.sources.map((source, idx) => (
                    source.web && (
                      <a
                        key={idx}
                        href={source.web.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between p-3 bg-[#0F141A] border border-[#1F262E] rounded-xl hover:bg-[#1F262E] hover:border-[#F7AC00]/30 transition-all group shadow-sm"
                      >
                        <div className="flex flex-col overflow-hidden">
                          <span className="text-xs font-semibold text-[#E6EDF3] truncate">{source.web.title || 'Referenced Document'}</span>
                          <span className="text-[10px] text-[#6B7785] truncate">{source.web.uri}</span>
                        </div>
                        <ChevronRight size={14} className="text-[#6B7785] group-hover:text-[#F29200] transition-colors shrink-0" />
                      </a>
                    )
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {!result && !loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8 opacity-60">
          {[
            "Live CISA advisories from the last 12 hours.",
            "Reddit/Forum discussions on new SSH vulnerabilities.",
            "GitHub commit comments referencing zero-day patches.",
            "Newly registered domains linked to APT28 activity."
          ].map((suggestion, i) => (
            <button
              key={i}
              onClick={() => setQuery(suggestion)}
              className="p-4 bg-[#161C22] border border-[#1F262E] rounded-xl text-left text-xs text-[#6B7785] hover:bg-[#1F262E] hover:text-[#E6EDF3] transition-all border-dashed hover:border-[#F29200]/50"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default IntelFeed;