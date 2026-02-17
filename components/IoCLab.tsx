
import React, { useState } from 'react';
import { Terminal, Copy, Download, Trash2, CheckCircle, Loader2, Filter, ChevronDown, Check } from 'lucide-react';
import { extractIoCs } from '../services/geminiService';
import { IoC } from '../types';
import AssetLinker from './AssetLinker';
import AttributionSelector from './AttributionSelector';

const IOC_TYPES: Array<IoC['type']> = ['IP', 'Domain', 'Hash', 'URL', 'Email'];

const IoCLab: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [iocs, setIocs] = useState<IoC[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  
  const [selectedExportTypes, setSelectedExportTypes] = useState<Set<IoC['type']>>(new Set(IOC_TYPES));
  const [showExportOptions, setShowExportOptions] = useState(false);

  const handleProcess = async () => {
    if (!inputText.trim()) return;
    setLoading(true);
    const results = await extractIoCs(inputText);
    setIocs(prev => [...results, ...prev]);
    setLoading(false);
  };

  const handleCopy = (value: string) => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleExportType = (type: IoC['type']) => {
    const next = new Set(selectedExportTypes);
    if (next.has(type)) {
      next.delete(type);
    } else {
      next.add(type);
    }
    setSelectedExportTypes(next);
  };

  const handleExportCSV = () => {
    const filteredIocs = iocs.filter(ioc => selectedExportTypes.has(ioc.type));
    if (filteredIocs.length === 0) return;

    const headers = ['Type', 'Value', 'Description'];
    const rows = filteredIocs.map(ioc => [
      ioc.type,
      `"${ioc.value.replace(/"/g, '""')}"`,
      `"${ioc.description.replace(/"/g, '""')}"`
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(e => e.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `sentinel_iocs_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setShowExportOptions(false);
  };

  const availableFilteredCount = iocs.filter(ioc => selectedExportTypes.has(ioc.type)).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-[calc(100vh-160px)] animate-in fade-in duration-500">
      {/* Input Section */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-[#E6EDF3]">IoC Extraction Lab</h2>
            <p className="text-sm text-[#9BA7B4]">Paste raw reports, emails, or logs to harvest indicators</p>
          </div>
          <div className="p-2 bg-[#1F262E] rounded-lg text-[#F29200]">
            <Terminal size={20} />
          </div>
        </div>
        <div className="flex-1 relative">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Paste your threat report text here..."
            className="w-full h-full bg-[#161C22] border border-[#1F262E] rounded-3xl p-6 text-[#9BA7B4] font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#F29200]/50 resize-none"
          />
          <button
            onClick={handleProcess}
            disabled={loading || !inputText}
            className="absolute bottom-6 right-6 bg-[#F29200] hover:bg-[#EE7F00] text-[#E6EDF3] px-8 py-3 rounded-2xl font-bold transition-all shadow-xl disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? <Loader2 className="animate-spin" size={20} /> : 'Extract IoCs'}
          </button>
        </div>
      </div>

      {/* Output Section */}
      <div className="bg-[#161C22] border border-[#1F262E] rounded-3xl flex flex-col overflow-hidden">
        <div className="p-6 border-b border-[#1F262E] flex justify-between items-center bg-[#1F262E]/50">
          <h3 className="font-bold text-[#E6EDF3]">Extracted Indicators ({iocs.length})</h3>
          <div className="flex gap-2 relative">
            <button 
              onClick={() => setIocs([])}
              className="p-2 text-[#6B7785] hover:text-[#D83A3A] hover:bg-[#1F262E] rounded-lg transition-colors"
              title="Clear All"
            >
              <Trash2 size={18} />
            </button>
            
            <div className="relative">
              <button 
                onClick={() => setShowExportOptions(!showExportOptions)}
                disabled={iocs.length === 0}
                className={`p-2 rounded-lg transition-colors flex items-center gap-1 ${
                  iocs.length > 0 
                  ? 'text-[#9BA7B4] hover:text-[#F29200] hover:bg-[#1F262E]' 
                  : 'text-[#6B7785] cursor-not-allowed'
                }`}
                title="Export CSV Options"
              >
                <Download size={18} />
                <ChevronDown size={14} className={`transition-transform ${showExportOptions ? 'rotate-180' : ''}`} />
              </button>

              {showExportOptions && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowExportOptions(false)} />
                  <div className="absolute right-0 top-full mt-2 w-56 bg-[#1F262E] border border-[#161C22] rounded-xl shadow-2xl z-50 p-3 animate-in fade-in zoom-in-95 duration-100">
                    <div className="text-[10px] font-bold text-[#6B7785] uppercase tracking-widest mb-3 px-1">Export Filters</div>
                    <div className="space-y-1 mb-4">
                      {IOC_TYPES.map(type => (
                        <button
                          key={type}
                          onClick={() => toggleExportType(type)}
                          className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-[#161C22] transition-colors group"
                        >
                          <span className={`text-xs ${selectedExportTypes.has(type) ? 'text-[#E6EDF3]' : 'text-[#6B7785]'}`}>{type}</span>
                          <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                            selectedExportTypes.has(type) ? 'bg-[#F29200] border-[#F29200] text-[#E6EDF3]' : 'border-[#161C22]'
                          }`}>
                            {selectedExportTypes.has(type) && <Check size={12} />}
                          </div>
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={handleExportCSV}
                      disabled={availableFilteredCount === 0}
                      className="w-full bg-[#F29200] hover:bg-[#EE7F00] disabled:opacity-50 text-[#E6EDF3] py-2 rounded-lg text-xs font-bold transition-all shadow-lg shadow-[#F29200]/20"
                    >
                      Download {availableFilteredCount} CSV
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {iocs.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-[#6B7785] space-y-4 opacity-50">
              <Terminal size={48} />
              <p className="text-sm italic">Queue empty. Processing required.</p>
            </div>
          ) : (
            iocs.map((ioc, idx) => (
              <div key={idx} className="group flex flex-col p-4 bg-[#0F141A] border border-[#1F262E] rounded-2xl hover:border-[#F29200]/30 transition-all gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex gap-4 items-center">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                      ioc.type === 'IP' ? 'text-[#1F6FEB] border-[#1F6FEB]/30' :
                      ioc.type === 'Hash' ? 'text-[#F29200] border-[#F29200]/30' :
                      ioc.type === 'Domain' ? 'text-[#2EA043] border-[#2EA043]/30' :
                      'text-[#F29200] border-[#F29200]/30'
                    }`}>
                      {ioc.type}
                    </span>
                    <div>
                      <p className="text-sm font-mono text-[#E6EDF3] break-all">{ioc.value}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <AssetLinker type="ioc" data={ioc} />
                    <button 
                      onClick={() => handleCopy(ioc.value)}
                      className="p-1.5 text-[#9BA7B4] hover:text-[#F29200] hover:bg-[#1F262E] rounded-lg"
                    >
                      {copied ? <CheckCircle size={14} className="text-[#2EA043]" /> : <Copy size={14} />}
                    </button>
                  </div>
                </div>
                <div className="flex justify-between items-center border-t border-[#1F262E] pt-3">
                  <p className="text-[10px] text-[#6B7785] font-medium truncate max-w-[200px]">{ioc.description}</p>
                  <AttributionSelector assetId={ioc.value} assetType="ioc" />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default IoCLab;