
import React, { useState, useEffect } from 'react';
import { Briefcase, Plus, Search, Filter, Clock, User, ChevronRight, Trash2, Edit3, X, Save, AlertTriangle, Shield, Terminal, Sparkles, Loader2 } from 'lucide-react';
import { getCases, saveCase, deleteCase } from '../services/caseService';
import { summarizeCaseIntelligence } from '../services/geminiService';
import { Case } from '../types';

const CaseManagement: React.FC = () => {
  const [cases, setCases] = useState<Case[]>([]);
  const [selectedCase, setSelectedCase] = useState<Case | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [search, setSearch] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);

  const [newCaseData, setNewCaseData] = useState({
    title: '',
    analyst: 'Admin Engineer',
    notes: ''
  });

  useEffect(() => {
    setCases(getCases());
  }, []);

  const handleCreate = () => {
    const freshCase: Case = {
      id: crypto.randomUUID(),
      title: newCaseData.title || 'Untitled Investigation',
      status: 'Open',
      analyst: newCaseData.analyst,
      notes: newCaseData.notes,
      createdAt: new Date().toISOString(),
      intelReports: [],
      aptProfiles: [],
      iocs: []
    };
    saveCase(freshCase);
    setCases(getCases());
    setIsCreating(false);
    setNewCaseData({ title: '', analyst: 'Admin Engineer', notes: '' });
  };

  const handleUpdateStatus = (id: string, status: Case['status']) => {
    const target = cases.find(c => c.id === id);
    if (target) {
      const updated = { ...target, status };
      saveCase(updated);
      setCases(getCases());
      if (selectedCase?.id === id) setSelectedCase(updated);
    }
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this case?')) {
      deleteCase(id);
      setCases(getCases());
      if (selectedCase?.id === id) setSelectedCase(null);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedCase) return;
    setAnalyzing(true);
    try {
      const summary = await summarizeCaseIntelligence(selectedCase);
      setAiSummary(summary);
    } catch (error) {
      console.error(error);
    } finally {
      setAnalyzing(false);
    }
  };

  const filteredCases = cases.filter(c => 
    c.title.toLowerCase().includes(search.toLowerCase()) || 
    c.analyst.toLowerCase().includes(search.toLowerCase())
  );

  const getStatusColor = (status: Case['status']) => {
    switch (status) {
      case 'Open': return 'bg-[#1F6FEB]/20 text-[#1F6FEB] border-[#1F6FEB]/30';
      case 'Investigating': return 'bg-[#F29200]/20 text-[#F29200] border-[#F29200]/30';
      case 'Resolved': return 'bg-[#2EA043]/20 text-[#2EA043] border-[#2EA043]/30';
      case 'Closed': return 'bg-[#6B7785]/20 text-[#9BA7B4] border-[#6B7785]/30';
    }
  };

  return (
    <div className="h-[calc(100vh-160px)] flex flex-col space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-[#E6EDF3]">Case Management</h2>
          <p className="text-[#9BA7B4] text-sm">Organize and track multi-vector threat investigations</p>
        </div>
        <button 
          onClick={() => setIsCreating(true)}
          className="bg-[#F29200] hover:bg-[#EE7F00] text-[#E6EDF3] px-4 py-2 rounded-xl flex items-center gap-2 font-bold transition-all shadow-lg shadow-[#F29200]/20"
        >
          <Plus size={18} /> New Case
        </button>
      </div>

      <div className="flex-1 flex gap-8 min-h-0">
        {/* Cases List */}
        <div className="w-1/3 bg-[#1F262E] border border-[#161C22] rounded-3xl flex flex-col overflow-hidden">
          <div className="p-4 border-b border-[#161C22] space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7785]" size={16} />
              <input 
                type="text"
                placeholder="Search cases..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-[#0F141A] border border-[#161C22] rounded-xl py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#F29200]"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
            {filteredCases.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center opacity-30 text-[#6B7785]">
                <Briefcase size={48} className="mb-4" />
                <p className="text-sm italic">No active investigations</p>
              </div>
            ) : (
              filteredCases.map(c => (
                <button
                  key={c.id}
                  onClick={() => {
                    setSelectedCase(c);
                    setAiSummary(null);
                  }}
                  className={`w-full text-left p-4 rounded-2xl border transition-all group ${
                    selectedCase?.id === c.id 
                      ? 'bg-[#F29200]/10 border-[#F29200]/40' 
                      : 'bg-[#0F141A]/50 border-[#161C22] hover:border-[#F29200]/40'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getStatusColor(c.status)}`}>
                      {c.status}
                    </span>
                    <span className="text-[10px] text-[#6B7785] mono">{new Date(c.createdAt).toLocaleDateString()}</span>
                  </div>
                  <h4 className="font-bold text-[#E6EDF3] mb-1 group-hover:text-[#F29200] transition-colors">{c.title}</h4>
                  <div className="flex items-center gap-2 text-[10px] text-[#9BA7B4] font-medium">
                    <User size={12} /> {c.analyst}
                    <div className="w-1 h-1 rounded-full bg-[#1F262E] mx-1" />
                    {c.intelReports.length + c.aptProfiles.length + c.iocs.length} Assets
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Case Detail View */}
        <div className="flex-1 bg-[#161C22] border border-[#1F262E] rounded-3xl flex flex-col overflow-hidden">
          {selectedCase ? (
            <div className="flex-1 flex flex-col min-h-0">
              <div className="p-8 border-b border-[#1F262E] bg-[#0F141A]/30 flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-2xl font-bold text-[#E6EDF3]">{selectedCase.title}</h3>
                    <select 
                      value={selectedCase.status}
                      onChange={(e) => handleUpdateStatus(selectedCase.id, e.target.value as any)}
                      className={`text-xs font-bold px-2 py-1 rounded border bg-transparent focus:outline-none ${getStatusColor(selectedCase.status)}`}
                    >
                      <option value="Open">Open</option>
                      <option value="Investigating">Investigating</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-[#9BA7B4]">
                    <span className="flex items-center gap-1"><User size={14} /> {selectedCase.analyst}</span>
                    <span className="flex items-center gap-1"><Clock size={14} /> Created {new Date(selectedCase.createdAt).toLocaleString()}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={handleAnalyze}
                    disabled={analyzing}
                    className="flex items-center gap-2 bg-[#F29200] hover:bg-[#EE7F00] text-[#E6EDF3] px-4 py-2 rounded-xl text-xs font-bold shadow-lg shadow-[#F29200]/20 disabled:opacity-50 transition-all"
                  >
                    {analyzing ? <Loader2 className="animate-spin" size={14} /> : <Sparkles size={14} />}
                    AI Analyst Brief
                  </button>
                  <button 
                    onClick={() => handleDelete(selectedCase.id)}
                    className="p-2 text-[#6B7785] hover:text-[#D83A3A] hover:bg-[#D83A3A]/10 rounded-lg transition-all"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
                {/* AI Summary Section */}
                {aiSummary && (
                  <div className="p-6 bg-[#F29200]/5 border border-[#F29200]/20 rounded-2xl space-y-3 animate-in fade-in slide-in-from-top-4 duration-300">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-bold text-[#F29200] uppercase tracking-widest flex items-center gap-2">
                        <Sparkles size={14} /> Gemini Tactical Assessment
                      </h4>
                      <button onClick={() => setAiSummary(null)} className="text-[#6B7785] hover:text-[#9BA7B4]">
                        <X size={14} />
                      </button>
                    </div>
                    <p className="text-sm text-[#9BA7B4] leading-relaxed italic whitespace-pre-wrap">
                      {aiSummary}
                    </p>
                  </div>
                )}

                {/* Notes Section */}
                <section className="space-y-3">
                  <h4 className="text-xs font-bold text-[#6B7785] uppercase tracking-widest flex items-center gap-2">
                    <Edit3 size={14} /> Investigation Notes
                  </h4>
                  <textarea 
                    value={selectedCase.notes}
                    onChange={(e) => {
                      const updated = { ...selectedCase, notes: e.target.value };
                      setSelectedCase(updated);
                      saveCase(updated);
                    }}
                    placeholder="Document findings, TTPs, and next steps..."
                    className="w-full h-32 bg-[#0F141A] border border-[#1F262E] rounded-2xl p-4 text-sm text-[#9BA7B4] focus:outline-none focus:ring-1 focus:ring-[#F29200]/50 resize-none"
                  />
                </section>

                {/* Linked Assets */}
                <section className="space-y-6">
                   <h4 className="text-xs font-bold text-[#6B7785] uppercase tracking-widest">Linked Forensic Assets</h4>
                   
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Intel Reports */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-[10px] font-bold text-[#F29200] uppercase">
                          <AlertTriangle size={12} /> Intelligence Reports ({selectedCase.intelReports.length})
                        </div>
                        {selectedCase.intelReports.length === 0 ? (
                          <div className="p-4 rounded-xl border border-[#1F262E] border-dashed text-[10px] text-[#6B7785]">No reports linked</div>
                        ) : (
                          selectedCase.intelReports.map((r, i) => (
                            <div key={i} className="p-3 bg-[#0F141A] rounded-xl border border-[#1F262E] text-xs text-[#9BA7B4]">{r.title}</div>
                          ))
                        )}
                      </div>

                      {/* APT Profiles */}
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-[10px] font-bold text-[#F29200] uppercase">
                          <Shield size={12} /> APT Profiles ({selectedCase.aptProfiles.length})
                        </div>
                        {selectedCase.aptProfiles.length === 0 ? (
                          <div className="p-4 rounded-xl border border-[#1F262E] border-dashed text-[10px] text-[#6B7785]">No actors linked</div>
                        ) : (
                          selectedCase.aptProfiles.map((p, i) => (
                            <div key={i} className="p-3 bg-[#0F141A] rounded-xl border border-[#1F262E] text-xs text-[#9BA7B4]">{p.name}</div>
                          ))
                        )}
                      </div>

                      {/* IoCs */}
                      <div className="md:col-span-2 space-y-3">
                        <div className="flex items-center gap-2 text-[10px] font-bold text-[#F29200] uppercase">
                          <Terminal size={12} /> Indicators of Compromise ({selectedCase.iocs.length})
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {selectedCase.iocs.length === 0 ? (
                            <div className="col-span-2 p-4 rounded-xl border border-[#1F262E] border-dashed text-[10px] text-[#6B7785]">No indicators linked</div>
                          ) : (
                            selectedCase.iocs.map((ioc, i) => (
                              <div key={i} className="p-2 bg-[#0F141A] rounded-lg border border-[#1F262E] flex justify-between items-center group">
                                <span className="text-[10px] font-mono text-[#9BA7B4] truncate">{ioc.value}</span>
                                <span className="text-[8px] bg-[#1F262E] px-1 rounded uppercase text-[#6B7785]">{ioc.type}</span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                   </div>
                </section>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center space-y-4 opacity-40">
              <Briefcase size={64} className="text-[#6B7785]" />
              <div className="text-center">
                <p className="text-lg font-bold text-[#E6EDF3]">Investigation Workspace</p>
                <p className="text-sm text-[#9BA7B4]">Select an active case to begin analysis</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create Case Modal Overlay */}
      {isCreating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#0F141A]/80 backdrop-blur-sm">
          <div className="bg-[#161C22] border border-[#1F262E] rounded-3xl w-full max-w-md overflow-hidden animate-in zoom-in duration-200">
            <div className="p-6 border-b border-[#1F262E] flex justify-between items-center">
              <h3 className="font-bold text-[#E6EDF3] text-lg">Initialize New Investigation</h3>
              <button onClick={() => setIsCreating(false)} className="text-[#6B7785] hover:text-[#E6EDF3]"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-[#6B7785] uppercase tracking-widest">Case Title</label>
                <input 
                  type="text"
                  value={newCaseData.title}
                  onChange={e => setNewCaseData({ ...newCaseData, title: e.target.value })}
                  placeholder="e.g. Operation Shadow Strike"
                  className="w-full bg-[#0F141A] border border-[#1F262E] rounded-xl p-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#F29200]"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-[#6B7785] uppercase tracking-widest">Lead Analyst</label>
                <input 
                  type="text"
                  value={newCaseData.analyst}
                  onChange={e => setNewCaseData({ ...newCaseData, analyst: e.target.value })}
                  className="w-full bg-[#0F141A] border border-[#1F262E] rounded-xl p-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#F29200]"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-[#6B7785] uppercase tracking-widest">Initial Context</label>
                <textarea 
                  value={newCaseData.notes}
                  onChange={e => setNewCaseData({ ...newCaseData, notes: e.target.value })}
                  className="w-full h-24 bg-[#0F141A] border border-[#1F262E] rounded-xl p-3 text-sm focus:outline-none focus:ring-1 focus:ring-[#F29200] resize-none"
                />
              </div>
              <button 
                onClick={handleCreate}
                className="w-full bg-[#F29200] hover:bg-[#EE7F00] text-[#E6EDF3] py-3 rounded-xl font-bold flex items-center justify-center gap-2 mt-4"
              >
                <Save size={18} /> Deploy Case
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CaseManagement;