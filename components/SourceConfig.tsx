import React, { useState, useEffect } from 'react';
import { Settings, CheckCircle, XCircle, Globe, Database, RefreshCw } from 'lucide-react';
import { OSINTSource, getSourcesConfig, saveSourcesConfig, DEFAULT_SOURCES } from '../services/osintService';

const SourceConfig: React.FC = () => {
  const [sources, setSources] = useState<OSINTSource[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSources(getSourcesConfig());
  }, []);

  const toggleSource = (id: string) => {
    setSources(prev => prev.map(s => 
      s.id === id ? { ...s, enabled: !s.enabled } : s
    ));
  };

  const handleSave = () => {
    setSaving(true);
    saveSourcesConfig(sources);
    setTimeout(() => {
      setSaving(false);
      alert('Sources configuration saved! Changes will take effect on next refresh.');
    }, 300);
  };

  const handleReset = () => {
    if (confirm('Reset to default sources configuration?')) {
      setSources(DEFAULT_SOURCES);
      saveSourcesConfig(DEFAULT_SOURCES);
    }
  };

  const getSourceIcon = (type: string) => {
    switch (type) {
      case 'rss': return <Globe size={16} className="text-[#1F6FEB]" />;
      case 'api': return <Database size={16} className="text-[#F29200]" />;
      default: return <Settings size={16} className="text-[#6B7785]" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Settings className="text-[#F29200]" size={24} />
          <div>
            <h3 className="text-xl font-bold text-[#E6EDF3]">OSINT Sources Configuration</h3>
            <p className="text-sm text-[#9BA7B4]">Enable or disable intelligence sources</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleReset}
            className="px-4 py-2 bg-[#1F262E] hover:bg-[#161C22] text-[#9BA7B4] rounded-xl text-sm font-medium transition-colors"
          >
            Reset Defaults
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 bg-[#F29200] hover:bg-[#EE7F00] text-[#E6EDF3] rounded-xl text-sm font-bold transition-all disabled:opacity-50 flex items-center gap-2"
          >
            {saving ? <RefreshCw size={16} className="animate-spin" /> : 'Save Configuration'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sources.map(source => (
          <div
            key={source.id}
            className={`p-4 rounded-2xl border transition-all ${
              source.enabled
                ? 'bg-[#161C22] border-[#F29200]/30'
                : 'bg-[#0F141A] border-[#1F262E] opacity-60'
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                {getSourceIcon(source.type)}
                <div>
                  <h4 className="font-bold text-[#E6EDF3]">{source.name}</h4>
                  <p className="text-[10px] text-[#6B7785] uppercase tracking-widest">{source.type.toUpperCase()}</p>
                </div>
              </div>
              <button
                onClick={() => toggleSource(source.id)}
                className={`p-2 rounded-lg transition-colors ${
                  source.enabled
                    ? 'bg-[#2EA043]/20 text-[#2EA043]'
                    : 'bg-[#1F262E] text-[#6B7785]'
                }`}
                aria-label={`${source.enabled ? 'Disable' : 'Enable'} ${source.name}`}
              >
                {source.enabled ? <CheckCircle size={18} /> : <XCircle size={18} />}
              </button>
            </div>
            
            {source.apiKeyEnv && (
              <div className="mt-3 pt-3 border-t border-[#1F262E]">
                <p className="text-[10px] text-[#6B7785]">
                  Requires API key: <code className="text-[#F29200]">{source.apiKeyEnv}</code>
                </p>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="p-4 bg-[#1F262E]/50 border border-[#161C22] rounded-xl">
        <p className="text-xs text-[#9BA7B4]">
          <strong className="text-[#F29200]">Note:</strong> RSS feeds use a public CORS proxy. For production use, 
          set up your own backend proxy. API sources like NVD and GitHub are free and don't require API keys.
        </p>
      </div>
    </div>
  );
};

export default SourceConfig;
