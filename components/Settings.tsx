import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Key, Trash2, AlertCircle, CheckCircle, RefreshCw, Database, Shield, Globe } from 'lucide-react';
import { getMuteRules, deleteMuteRule } from '../services/muteService';
import { getCases, deleteCase } from '../services/caseService';
import { getAttributions } from '../services/attributionService';
import { MuteRule } from '../types';
import SourceConfig from './SourceConfig';

const Settings: React.FC = () => {
  const [muteRules, setMuteRules] = useState<MuteRule[]>([]);
  const [casesCount, setCasesCount] = useState(0);
  const [attributionsCount, setAttributionsCount] = useState(0);
  const [apiKeyStatus, setApiKeyStatus] = useState<'valid' | 'missing' | 'checking'>('checking');

  useEffect(() => {
    setMuteRules(getMuteRules());
    setCasesCount(getCases().length);
    setAttributionsCount(getAttributions().length);
    
    // Check API key status
    const key = process.env.API_KEY || process.env.GEMINI_API_KEY || "";
    setApiKeyStatus(key ? 'valid' : 'missing');
  }, []);

  const handleClearMuteRules = () => {
    if (confirm('Clear all mute rules?')) {
      muteRules.forEach(rule => deleteMuteRule(rule.id));
      setMuteRules([]);
    }
  };

  const handleClearCases = () => {
    if (confirm('Delete all cases? This cannot be undone.')) {
      getCases().forEach(c => deleteCase(c.id));
      setCasesCount(0);
    }
  };

  const handleClearStorage = () => {
    if (confirm('Clear all local data? This will delete cases, mute rules, and attributions.')) {
      localStorage.removeItem('sentinel_mute_rules');
      localStorage.removeItem('sentinel_cases');
      localStorage.removeItem('sentinel_attributions');
      setMuteRules([]);
      setCasesCount(0);
      setAttributionsCount(0);
    }
  };

  const [activeTab, setActiveTab] = useState<'general' | 'sources'>('general');

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-[#1F262E] rounded-xl text-[#F29200]">
          <SettingsIcon size={24} />
        </div>
        <div>
          <h2 className="text-3xl font-bold text-[#E6EDF3]">Settings</h2>
          <p className="text-[#9BA7B4] text-sm">Configure ERIS system preferences</p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 border-b border-[#1F262E]">
        <button
          onClick={() => setActiveTab('general')}
          className={`px-4 py-2 font-medium transition-colors ${
            activeTab === 'general'
              ? 'text-[#F29200] border-b-2 border-[#F29200]'
              : 'text-[#6B7785] hover:text-[#9BA7B4]'
          }`}
        >
          General
        </button>
        <button
          onClick={() => setActiveTab('sources')}
          className={`px-4 py-2 font-medium transition-colors flex items-center gap-2 ${
            activeTab === 'sources'
              ? 'text-[#F29200] border-b-2 border-[#F29200]'
              : 'text-[#6B7785] hover:text-[#9BA7B4]'
          }`}
        >
          <Globe size={16} />
          OSINT Sources
        </button>
      </div>

      {activeTab === 'sources' ? (
        <SourceConfig />
      ) : (
        <>
      {/* API Configuration */}
      <div className="bg-[#161C22] border border-[#1F262E] rounded-3xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <Key className="text-[#F29200]" size={20} />
          <h3 className="text-xl font-bold text-[#E6EDF3]">API Configuration</h3>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-[#0F141A] rounded-xl border border-[#1F262E]">
            <div className="flex items-center gap-3">
              {apiKeyStatus === 'checking' && <RefreshCw className="text-[#6B7785] animate-spin" size={18} />}
              {apiKeyStatus === 'valid' && <CheckCircle className="text-[#2EA043]" size={18} />}
              {apiKeyStatus === 'missing' && <AlertCircle className="text-[#D83A3A]" size={18} />}
              <div>
                <p className="text-sm font-bold text-[#E6EDF3]">Gemini API Key</p>
                <p className="text-xs text-[#6B7785]">
                  {apiKeyStatus === 'valid' 
                    ? 'API key is configured' 
                    : apiKeyStatus === 'missing'
                    ? 'Set GEMINI_API_KEY in .env.local'
                    : 'Checking...'}
                </p>
              </div>
            </div>
            {apiKeyStatus === 'missing' && (
              <div className="px-3 py-1 bg-[#D83A3A]/10 border border-[#D83A3A]/30 rounded-lg">
                <span className="text-[10px] font-bold text-[#D83A3A] uppercase">Required</span>
              </div>
            )}
          </div>
          <p className="text-xs text-[#6B7785] italic">
            API key is loaded from environment variables. Update .env.local and restart the dev server.
          </p>
        </div>
      </div>

      {/* Data Management */}
      <div className="bg-[#161C22] border border-[#1F262E] rounded-3xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <Database className="text-[#F29200]" size={20} />
          <h3 className="text-xl font-bold text-[#E6EDF3]">Data Management</h3>
        </div>
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-[#0F141A] rounded-xl border border-[#1F262E]">
              <p className="text-[10px] font-bold text-[#6B7785] uppercase mb-2">Mute Rules</p>
              <p className="text-2xl font-bold text-[#E6EDF3] mb-1">{muteRules.length}</p>
              {muteRules.length > 0 && (
                <button
                  onClick={handleClearMuteRules}
                  className="text-[10px] text-[#D83A3A] hover:text-[#E6EDF3] transition-colors"
                >
                  Clear All
                </button>
              )}
            </div>
            <div className="p-4 bg-[#0F141A] rounded-xl border border-[#1F262E]">
              <p className="text-[10px] font-bold text-[#6B7785] uppercase mb-2">Investigation Cases</p>
              <p className="text-2xl font-bold text-[#E6EDF3] mb-1">{casesCount}</p>
              {casesCount > 0 && (
                <button
                  onClick={handleClearCases}
                  className="text-[10px] text-[#D83A3A] hover:text-[#E6EDF3] transition-colors"
                >
                  Delete All
                </button>
              )}
            </div>
            <div className="p-4 bg-[#0F141A] rounded-xl border border-[#1F262E]">
              <p className="text-[10px] font-bold text-[#6B7785] uppercase mb-2">Attributions</p>
              <p className="text-2xl font-bold text-[#E6EDF3] mb-1">{attributionsCount}</p>
            </div>
          </div>
          <div className="pt-4 border-t border-[#1F262E]">
            <button
              onClick={handleClearStorage}
              className="flex items-center gap-2 px-4 py-2 bg-[#D83A3A]/10 hover:bg-[#D83A3A]/20 border border-[#D83A3A]/30 rounded-xl text-sm font-bold text-[#D83A3A] transition-all"
            >
              <Trash2 size={16} />
              Clear All Local Data
            </button>
          </div>
        </div>
      </div>

      {/* System Information */}
      <div className="bg-[#161C22] border border-[#1F262E] rounded-3xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <Shield className="text-[#F29200]" size={20} />
          <h3 className="text-xl font-bold text-[#E6EDF3]">System Information</h3>
        </div>
        <div className="space-y-3">
          <div className="flex justify-between items-center p-3 bg-[#0F141A] rounded-xl border border-[#1F262E]">
            <span className="text-sm text-[#9BA7B4]">Version</span>
            <span className="text-sm font-bold text-[#E6EDF3]">0.0.0</span>
          </div>
          <div className="flex justify-between items-center p-3 bg-[#0F141A] rounded-xl border border-[#1F262E]">
            <span className="text-sm text-[#9BA7B4]">Storage</span>
            <span className="text-sm font-bold text-[#E6EDF3]">Local Browser Storage</span>
          </div>
          <div className="flex justify-between items-center p-3 bg-[#0F141A] rounded-xl border border-[#1F262E]">
            <span className="text-sm text-[#9BA7B4]">Data Persistence</span>
            <span className="text-sm font-bold text-[#E6EDF3]">Client-Side Only</span>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};

export default Settings;
