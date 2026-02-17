
import React, { useState, useEffect } from 'react';
import { Search, MapPin, Target, Wrench, Clock, Loader2, Shield, UserCheck, ExternalLink, Activity, Sparkles, X } from 'lucide-react';
import { trackAPT, predictThreatEvolution } from '../services/geminiService';
import { APTProfile, ManualAttribution } from '../types';
import AssetLinker from './AssetLinker';
import { getAttributionsByActor, KNOWN_ACTORS } from '../services/attributionService';

const APTTracker: React.FC = () => {
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<APTProfile | null>(null);
  const [attributions, setAttributions] = useState<ManualAttribution[]>([]);
  const [predicting, setPredicting] = useState(false);
  const [prediction, setPrediction] = useState<string | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!search.trim()) return;
    setLoading(true);
    setPrediction(null);
    const data = await trackAPT(search);
    setProfile(data);
    setLoading(false);
  };

  const handlePredict = async () => {
    if (!profile) return;
    setPredicting(true);
    try {
      const res = await predictThreatEvolution(profile);
      setPrediction(res);
    } catch (error) {
      console.error(error);
    } finally {
      setPredicting(false);
    }
  };

  useEffect(() => {
    if (profile) {
      setAttributions(getAttributionsByActor(profile.name));
    }
  }, [profile]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-[#E6EDF3] mb-2">APT Profiling</h2>
          <p className="text-[#9BA7B4]">Detailed dossiers on known threat actors and state-sponsored groups</p>
        </div>
        
        <form onSubmit={handleTrack} className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7785]" size={16} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Actor Name..."
              className="bg-[#161C22] border border-[#1F262E] rounded-lg py-2 pl-10 pr-4 text-sm text-[#E6EDF3] focus:outline-none focus:ring-1 focus:ring-[#F29200] w-64"
            />
          </div>
          <button 
            type="submit"
            disabled={loading}
            className="bg-[#1F262E] hover:bg-[#161C22] text-[#E6EDF3] px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
          >
            {loading ? <Loader2 className="animate-spin" size={18} /> : 'Generate Dossier'}
          </button>
        </form>
      </div>

      {!profile && !loading && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {KNOWN_ACTORS.map((apt) => (
            <button
              key={apt}
              onClick={() => { setSearch(apt); trackAPT(apt).then(setProfile); }}
              className="p-4 bg-[#161C22] border border-[#1F262E] rounded-2xl text-center hover:border-[#F29200]/50 hover:bg-[#F29200]/5 transition-all group"
            >
              <div className="mb-2 flex justify-center">
                <div className="p-3 bg-[#1F262E] rounded-full group-hover:bg-[#F29200]/20 group-hover:text-[#F29200] transition-colors">
                  <Shield size={24} />
                </div>
              </div>
              <span className="text-sm font-bold text-[#9BA7B4]">{apt}</span>
            </button>
          ))}
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center justify-center h-64 space-y-4">
          <Loader2 className="text-[#F29200] animate-spin" size={48} />
          <p className="text-[#9BA7B4] animate-pulse">Scanning darknet indexes for group fingerprints...</p>
        </div>
      )}

      {profile && !loading && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in slide-in-from-top-4 duration-500">
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-[#161C22] border border-[#1F262E] rounded-3xl p-6">
              <div className="flex justify-between items-start mb-6">
                <h3 className="text-2xl font-bold text-[#E6EDF3] uppercase tracking-tight">{profile.name}</h3>
                <AssetLinker type="apt" data={profile} />
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[#1F262E] rounded-lg text-[#F29200]"><MapPin size={18} /></div>
                  <div>
                    <p className="text-[10px] text-[#6B7785] uppercase font-bold">Estimated Origin</p>
                    <p className="text-sm text-[#E6EDF3]">{profile.origin}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[#1F262E] rounded-lg text-[#F29200]"><Target size={18} /></div>
                  <div>
                    <p className="text-[10px] text-[#6B7785] uppercase font-bold">Targeted Sectors</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {profile.targetSectors.map(s => (
                        <span key={s} className="bg-[#1F262E] text-[#9BA7B4] text-[10px] px-2 py-0.5 rounded border border-[#161C22]">{s}</span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[#1F262E] rounded-lg text-[#F29200]"><Wrench size={18} /></div>
                  <div>
                    <p className="text-[10px] text-[#6B7785] uppercase font-bold">Signature Arsenal</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {profile.tools.map(t => (
                        <span key={t} className="bg-[#1F262E] text-[#9BA7B4] text-[10px] px-2 py-0.5 rounded border border-[#161C22]">{t}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <button 
              onClick={handlePredict}
              disabled={predicting}
              className="w-full bg-[#F29200] hover:bg-[#EE7F00] text-[#E6EDF3] py-4 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-xl shadow-[#F29200]/20 disabled:opacity-50 transition-all"
            >
              {predicting ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} />}
              Predict Next Tactical Evolution
            </button>

            {/* Manual Attribution Section */}
            <div className="bg-[#161C22] border border-[#1F262E] rounded-3xl overflow-hidden flex flex-col">
              <div className="p-4 border-b border-[#1F262E] bg-[#161C22]/50 flex items-center gap-2">
                <UserCheck size={16} className="text-[#F29200]" />
                <h4 className="text-xs font-bold text-[#E6EDF3] uppercase tracking-tight">Manual Attributions</h4>
              </div>
              <div className="p-4 space-y-3 max-h-64 overflow-y-auto custom-scrollbar">
                {attributions.length === 0 ? (
                  <p className="text-[10px] text-[#6B7785] italic text-center py-4">No manual incident links recorded.</p>
                ) : (
                  attributions.map((attr, idx) => (
                    <div key={idx} className="p-3 bg-[#0F141A] rounded-xl border border-[#1F262E] flex flex-col gap-1 group">
                      <div className="flex justify-between items-start">
                        <span className={`text-[8px] font-bold px-1 py-0.5 rounded uppercase ${attr.assetType === 'intel' ? 'bg-[#F29200]/20 text-[#F29200]' : 'bg-[#F29200]/20 text-[#F29200]'}`}>
                          {attr.assetType}
                        </span>
                        <span className="text-[8px] text-[#6B7785] mono">{new Date(attr.timestamp).toLocaleDateString()}</span>
                      </div>
                      <p className="text-[11px] text-[#9BA7B4] font-medium line-clamp-2">{attr.assetId}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
            
            <div className="bg-[#1F262E] border border-[#F29200]/20 rounded-3xl p-6">
              <h4 className="text-sm font-bold text-[#F29200] mb-2 uppercase tracking-widest">Analyst Brief</h4>
              <p className="text-xs text-[#9BA7B4] leading-relaxed italic">
                {profile.recentActivity || `Subject ${profile.name} demonstrates sophisticated capabilities targeting ${profile.targetSectors.join(', ')} sectors. Primary tools include ${profile.tools.slice(0, 3).join(', ')}.`}
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-8">
            {/* AI Prediction Section */}
            {prediction && (
              <div className="bg-[#161C22] border border-[#F29200]/30 rounded-3xl p-8 animate-in slide-in-from-right-8 duration-500 shadow-2xl shadow-[#F29200]/10">
                <div className="flex justify-between items-start mb-6">
                  <div className="flex items-center gap-3">
                    <Sparkles className="text-[#F29200]" size={24} />
                    <h3 className="text-xl font-bold text-[#E6EDF3]">Gemini Threat Projection</h3>
                  </div>
                  <button onClick={() => setPrediction(null)} className="text-[#6B7785] hover:text-[#E6EDF3]">
                    <X size={20} />
                  </button>
                </div>
                <div className="prose prose-invert max-w-none text-[#9BA7B4] text-base italic leading-relaxed whitespace-pre-wrap border-l-4 border-[#F29200] pl-6 bg-[#F29200]/5 py-4 rounded-r-xl">
                  {prediction}
                </div>
              </div>
            )}

            <div className="bg-[#161C22] border border-[#1F262E] rounded-3xl p-8">
              <div className="flex items-center gap-2 mb-6">
                <Clock className="text-[#F29200]" size={20} />
                <h3 className="text-xl font-bold text-[#E6EDF3]">Operational History & Recent Activity</h3>
              </div>
              <div className="prose prose-invert max-w-none">
                <p className="text-[#9BA7B4] leading-relaxed text-base whitespace-pre-wrap">
                  {profile.recentActivity}
                </p>
              </div>
              <div className="mt-12 p-4 bg-[#0F141A] rounded-2xl border border-[#1F262E] border-dashed">
                <h5 className="text-[10px] text-[#6B7785] uppercase font-bold mb-4">Correlation Indicators (TTPs)</h5>
                <div className="grid grid-cols-3 gap-4">
                  {['Initial Access', 'Execution', 'Persistence'].map(t => (
                    <div key={t} className="space-y-1">
                      <p className="text-xs font-semibold text-[#9BA7B4]">{t}</p>
                      <div className="h-1 bg-[#1F262E] rounded-full overflow-hidden">
                        <div className="h-full bg-[#F29200] w-2/3" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-[#161C22] border border-[#1F262E] rounded-3xl p-8">
               <div className="flex items-center gap-2 mb-6">
                <Activity className="text-[#F29200]" size={20} />
                <h3 className="text-xl font-bold text-[#E6EDF3]">Global Footprint Analysis</h3>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="p-6 bg-[#0F141A] rounded-2xl border border-[#1F262E] relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                    <Target size={64} className="text-[#F29200]" />
                  </div>
                  <h4 className="text-xs font-bold text-[#6B7785] uppercase mb-4 tracking-widest">Confidence Score</h4>
                  <div className="text-4xl font-bold text-[#E6EDF3] mb-2">{profile.confidence || 'High'}</div>
                  <p className="text-[10px] text-[#6B7785]">Based on cross-referenced intelligence sources.</p>
                </div>
                <div className="p-6 bg-[#0F141A] rounded-2xl border border-[#1F262E] relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                    <ExternalLink size={64} className="text-[#F29200]" />
                  </div>
                  <h4 className="text-xs font-bold text-[#6B7785] uppercase mb-4 tracking-widest">Known Aliases</h4>
                  <div className="flex flex-wrap gap-2">
                    {profile.aliases && profile.aliases.length > 0 ? (
                      profile.aliases.map(a => (
                        <span key={a} className="text-xs font-bold text-[#9BA7B4] bg-[#1F262E] px-2 py-1 rounded border border-[#161C22]">{a}</span>
                      ))
                    ) : (
                      <span className="text-xs text-[#6B7785] italic">No known aliases documented</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default APTTracker;