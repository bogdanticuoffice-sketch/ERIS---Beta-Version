
import React, { useEffect, useState, useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { AlertTriangle, ShieldCheck, Activity, Zap, ExternalLink, RefreshCw, Globe, MessageSquare, Database, Building, Bell, X, ShieldAlert, CheckCircle, Shield, VolumeX, Plus, Trash2, Clock, Crosshair, Target, Radio, AlertOctagon, Bug, Calendar, Fingerprint, Users, TrendingUp, Eye, FileSearch, BarChart3, Wifi } from 'lucide-react';
import { getHotThreats } from '../services/geminiService';
import { getHotThreatsFromOSINT } from '../services/osintService';
import { IntelligenceReport, Alert, ConfidenceLevel, MuteRule } from '../types';
import AssetLinker from './AssetLinker';
import { getMuteRules, saveMuteRule, deleteMuteRule, isAlertMuted } from '../services/muteService';

const Dashboard: React.FC = () => {
  const [reports, setReports] = useState<IntelligenceReport[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [muteRules, setMuteRules] = useState<MuteRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [showAlertConsole, setShowAlertConsole] = useState(true);
  const [showMuteSettings, setShowMuteSettings] = useState(false);

  // Mock data for Active Threat Campaigns
  const activeCampaigns = [
    { actor: 'Lazarus Group', status: 'Active', confidence: 'High', sector: 'Financial Services', lastActivity: '2h ago' },
    { actor: 'Volt Typhoon', status: 'Monitoring', confidence: 'Medium', sector: 'Critical Infrastructure', lastActivity: '5h ago' },
    { actor: 'APT28', status: 'Active', confidence: 'High', sector: 'Government', lastActivity: '1h ago' },
    { actor: 'Sandworm', status: 'Active', confidence: 'High', sector: 'Energy & Utilities', lastActivity: '4h ago' },
  ];

  // Mock data for Latest Critical Vulnerabilities
  const vulnerabilities = [
    { cveId: 'CVE-2024-21413', severity: 'Critical', status: 'Active Exploitation', product: 'Microsoft Outlook', date: '2024-02-13' },
    { cveId: 'CVE-2024-21626', severity: 'Critical', status: 'Public Exploit Available', product: 'runc (Container Runtime)', date: '2024-01-31' },
    { cveId: 'CVE-2023-46604', severity: 'Warning', status: 'Active Exploitation', product: 'Apache ActiveMQ', date: '2023-10-27' },
    { cveId: 'CVE-2024-21887', severity: 'Critical', status: 'Active Exploitation', product: 'Ivanti Connect Secure', date: '2024-01-10' },
    { cveId: 'CVE-2023-38831', severity: 'Warning', status: 'Known Exploited', product: 'WinRAR', date: '2023-08-23' },
  ];

  // Mock data for Threat Actor Activity
  const actorActivity = [
    { name: 'APT41', level: 'High', lastSeen: '1h ago', target: 'Healthcare & Pharma' },
    { name: 'FIN7', level: 'Moderate', lastSeen: '6h ago', target: 'Retail & Hospitality' },
    { name: 'Turla', level: 'Low', lastSeen: '2d ago', target: 'Government & NGOs' },
    { name: 'LockBit 3.0', level: 'High', lastSeen: '30m ago', target: 'Commercial Enterprises' },
  ];

  // Mock data for IOC Intelligence Summary
  const iocSummaryStats = [
    { label: 'Total IOCs', value: '4,812', icon: Database, color: 'text-[#F29200]' },
    { label: 'Domains', value: '1,240', icon: Globe, color: 'text-[#1F6FEB]' },
    { label: 'IP Addresses', value: '2,954', icon: Activity, color: 'text-[#D83A3A]' },
    { label: 'File Hashes', value: '618', icon: Fingerprint, color: 'text-[#2EA043]' },
  ];

  // Mute Form State
  const [muteType, setMuteType] = useState<'severity' | 'keyword'>('severity');
  const [muteValue, setMuteValue] = useState('');
  const [muteDuration, setMuteDuration] = useState('1'); // hours


  const fetchData = async () => {
    setLoading(true);
    try {
      // Try Gemini first, fallback to OSINT if no API key
      const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY || "";
      const data = apiKey 
        ? await getHotThreats().catch(() => getHotThreatsFromOSINT())
        : await getHotThreatsFromOSINT();
      setReports(data);
      setAlerts(prev => {
        const newAlerts: Alert[] = [];
        const existingTitles = new Set(prev.map(a => a.title));
        
        data.forEach((report) => {
          let triggerAlert = false;
          let severity: Alert['severity'] = 'Warning';

          if (report.threatLevel === 'Critical') {
            triggerAlert = true;
            severity = 'Critical';
          } else if (report.threatLevel === 'High') {
            triggerAlert = true;
            severity = 'High';
          }
          
          const keywordMatch = /ransomware|zero-day|exploit|breach|leak/i.test(report.title + report.summary);
          if (keywordMatch && !triggerAlert) {
            triggerAlert = true;
            severity = 'High';
          }

          if (triggerAlert && !existingTitles.has(report.title)) {
            newAlerts.push({
              id: crypto.randomUUID(),
              title: report.title,
              severity,
              timestamp: new Date(),
              details: report.summary,
              acknowledged: false
            });
          }
        });

        return newAlerts.length > 0 ? [...newAlerts, ...prev].slice(0, 20) : prev;
      });
      setLastUpdated(new Date());
      setMuteRules(getMuteRules());
    } catch (error) {
      console.error("Failed to fetch threat data", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 300000);
    return () => clearInterval(interval);
  }, []);

  const acknowledgeAlert = (id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a));
  };

  const clearAlerts = () => {
    setAlerts([]);
  };

  const handleAddMuteRule = () => {
    if (!muteValue) return;
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + parseInt(muteDuration));
    
    const newRule: MuteRule = {
      id: crypto.randomUUID(),
      type: muteType,
      value: muteValue,
      expiresAt: expiresAt.toISOString()
    };
    
    saveMuteRule(newRule);
    setMuteRules(getMuteRules());
    setMuteValue('');
  };

  const handleDeleteMuteRule = (id: string) => {
    deleteMuteRule(id);
    setMuteRules(getMuteRules());
  };

  const filteredAlerts = useMemo(() => {
    return alerts.filter(alert => !isAlertMuted(alert, muteRules));
  }, [alerts, muteRules]);

  const activeAlertsCount = useMemo(() => filteredAlerts.filter(a => !a.acknowledged).length, [filteredAlerts]);

  const chartData = [
    { name: '00:00', value: 40 },
    { name: '04:00', value: 30 },
    { name: '08:00', value: 65 },
    { name: '12:00', value: 45 },
    { name: '16:00', value: 85 },
    { name: '20:00', value: 55 },
    { name: '23:59', value: 70 },
  ];

  const exploitTrendData = [
    { name: '00:00', value: 15 },
    { name: '04:00', value: 25 },
    { name: '08:00', value: 45 },
    { name: '12:00', value: 35 },
    { name: '16:00', value: 65 },
    { name: '20:00', value: 95 },
    { name: '23:59', value: 80 },
  ];

  const getConfidenceStyle = (level: ConfidenceLevel | string) => {
    switch (level) {
      case 'Verified': 
      case 'High': return 'bg-[#2EA043]/10 text-[#2EA043] border-[#2EA043]/30';
      case 'Medium': return 'bg-[#F29200]/10 text-[#F29200] border-[#F29200]/30';
      case 'Low': 
      case 'Not Verified': return 'bg-[#D83A3A]/10 text-[#D83A3A] border-[#D83A3A]/30';
      default: return 'bg-[#1F262E]/10 text-[#9BA7B4] border-[#1F262E]/30';
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Critical': return '#D83A3A';
      case 'Warning': return '#F29200';
      case 'Info': return '#1F6FEB';
      default: return '#9BA7B4';
    }
  };

  const getActivityLevelColor = (level: string) => {
    switch (level) {
      case 'High': return 'text-[#D83A3A]';
      case 'Moderate': return 'text-[#F29200]';
      case 'Low': return 'text-[#1F6FEB]';
      default: return 'text-[#6B7785]';
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 relative pb-12">
      {activeAlertsCount > 0 && !showAlertConsole && (
        <div className="fixed bottom-8 right-8 z-50 animate-bounce">
          <button 
            onClick={() => setShowAlertConsole(true)}
            className="flex items-center gap-3 bg-[#D83A3A] hover:bg-[#D83A3A]/90 text-[#E6EDF3] px-6 py-3 rounded-full shadow-2xl transition-all"
          >
            <Bell size={20} className="animate-pulse" />
            <span className="font-bold text-sm tracking-tight">{activeAlertsCount} Critical Signals Detected</span>
          </button>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-3xl font-bold text-[#E6EDF3] tracking-tight">Welcome to ERIS</h2>
          <p className="text-[#9BA7B4] text-sm font-semibold uppercase tracking-tight">Event Reconnaissance and Intelligence System</p>
          <p className="text-[#6B7785] text-xs font-medium italic">Detect early. Understand faster.</p>
        </div>
        
        {/* Operational Status Indicators */}
        <div className="flex items-center gap-8 bg-[#1F262E]/80 backdrop-blur p-3 px-6 rounded-2xl border border-[#161C22] shadow-xl">
          <div className="flex items-center gap-3 border-r border-[#161C22] pr-6">
            <div className="flex flex-col">
               <span className="text-[8px] font-bold text-[#6B7785] uppercase tracking-widest mb-0.5">Feeds Active</span>
               <div className="flex items-center gap-1.5">
                 <div className="w-2 h-2 rounded-full bg-[#2EA043] animate-pulse" />
                 <span className="text-[10px] font-bold text-[#E6EDF3]">8 / 8 ACTIVE</span>
               </div>
            </div>
          </div>
          <div className="flex items-center gap-3 border-r border-[#161C22] pr-6">
            <div className="flex flex-col">
               <span className="text-[8px] font-bold text-[#6B7785] uppercase tracking-widest mb-0.5">Sources</span>
               <div className="flex items-center gap-1.5">
                 <Database size={12} className="text-[#F29200]" />
                 <span className="text-[10px] font-bold text-[#E6EDF3]">24 CONNECTED</span>
               </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex flex-col">
               <span className="text-[8px] font-bold text-[#6B7785] uppercase tracking-widest mb-0.5">Last Update</span>
               <div className="flex items-center gap-1.5">
                 <RefreshCw size={12} className={`text-[#F29200] ${loading ? 'animate-spin' : ''}`} />
                 <span className="text-[10px] font-bold text-[#E6EDF3] mono uppercase">{lastUpdated.toLocaleTimeString()}</span>
               </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        <div className="lg:col-span-3 space-y-8">
          {/* Main Dashboard Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { label: 'OSINT Signals', value: '1,244', icon: Activity, color: 'text-[#F29200]' },
              { label: 'Verified Exploits', value: '28', icon: AlertTriangle, color: 'text-[#D83A3A]' },
              { label: 'Active Alerts', value: filteredAlerts.length.toString(), icon: ShieldAlert, color: 'text-[#D83A3A]' },
            ].map((stat, idx) => (
              <div key={idx} className="bg-[#161C22] p-6 rounded-2xl border border-[#1F262E] hover:border-[#F7AC00]/30 transition-all group">
                <div className="flex justify-between items-start mb-4">
                  <div className={`p-3 rounded-xl bg-[#1F262E] group-hover:bg-[#161C22] transition-colors ${stat.color}`}>
                    <stat.icon size={22} />
                  </div>
                  <span className="text-[10px] font-bold text-[#6B7785] uppercase tracking-widest">Rolling 24h</span>
                </div>
                <h3 className="text-3xl font-bold text-[#E6EDF3] mb-1">{stat.value}</h3>
                <p className="text-xs text-[#9BA7B4] font-medium">{stat.label}</p>
              </div>
            ))}
          </div>

          {/* Main Chart Card: Global OSINT Volatility */}
          <div className="bg-[#161C22] p-6 rounded-2xl border border-[#1F262E]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-[#E6EDF3] flex items-center gap-2">
                <Activity className="text-[#F29200]" size={18} />
                Global OSINT Volatility
              </h3>
            </div>
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F29200" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#F29200" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1F262E" vertical={false} />
                  <XAxis dataKey="name" stroke="#6B7785" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#6B7785" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1F262E', border: '1px solid #161C22', borderRadius: '8px' }}
                    itemStyle={{ color: '#F29200' }}
                  />
                  <Area type="monotone" dataKey="value" stroke="#F29200" fillOpacity={1} fill="url(#colorValue)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* New Chart Card: Exploit Activity Trend */}
          <div className="bg-[#161C22] p-6 rounded-2xl border border-[#1F262E]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-[#E6EDF3] flex items-center gap-2">
                <BarChart3 className="text-[#D83A3A]" size={18} />
                Exploit Activity Trend
              </h3>
            </div>
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={exploitTrendData}>
                  <defs>
                    <linearGradient id="colorExploit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D83A3A" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#D83A3A" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1F262E" vertical={false} />
                  <XAxis dataKey="name" stroke="#6B7785" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#6B7785" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1F262E', border: '1px solid #161C22', borderRadius: '8px' }}
                    itemStyle={{ color: '#D83A3A' }}
                  />
                  <Area type="monotone" dataKey="value" stroke="#D83A3A" fillOpacity={1} fill="url(#colorExploit)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Section: Active Threat Campaigns */}
          <div className="space-y-6">
            <div className="flex items-center justify-between px-2">
              <h3 className="font-bold text-[#E6EDF3] flex items-center gap-2 text-xl">
                <Crosshair className="text-[#F29200]" size={20} />
                Active Threat Campaigns
              </h3>
              <span className="text-[10px] font-bold text-[#6B7785] uppercase tracking-widest bg-[#1F262E] px-3 py-1 rounded-full border border-[#161C22]">
                Global Sector Tracking
              </span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeCampaigns.map((campaign, idx) => (
                <div key={idx} className="bg-[#161C22] border border-[#1F262E] rounded-2xl p-5 hover:border-[#F7AC00]/30 transition-all group shadow-lg">
                  <div className="flex justify-between items-start mb-4">
                    <div className="space-y-1">
                      <h4 className="text-lg font-bold text-[#E6EDF3] group-hover:text-[#F29200] transition-colors">{campaign.actor}</h4>
                      <div className="flex items-center gap-2">
                        <Radio size={12} className={campaign.status === 'Active' ? 'text-[#2EA043] animate-pulse' : 'text-[#F29200]'} />
                        <span className={`text-[10px] font-bold uppercase tracking-tight ${campaign.status === 'Active' ? 'text-[#2EA043]' : 'text-[#F29200]'}`}>
                          {campaign.status}
                        </span>
                      </div>
                    </div>
                    <div className={`px-2 py-1 rounded text-[9px] font-bold uppercase border ${getConfidenceStyle(campaign.confidence)}`}>
                      {campaign.confidence} Confidence
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-[#1F262E]">
                    <div>
                      <p className="text-[9px] font-bold text-[#6B7785] uppercase tracking-widest mb-1">Target Sector</p>
                      <div className="flex items-center gap-1.5 text-xs text-[#9BA7B4]">
                        <Target size={12} className="text-[#F29200]" />
                        {campaign.sector}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] font-bold text-[#6B7785] uppercase tracking-widest mb-1">Last Activity</p>
                      <div className="flex items-center justify-end gap-1.5 text-xs text-[#9BA7B4] mono">
                        <Clock size={12} className="text-[#6B7785]" />
                        {campaign.lastActivity}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section: Latest Critical Vulnerabilities */}
          <div className="space-y-6">
            <div className="flex items-center justify-between px-2">
              <h3 className="font-bold text-[#E6EDF3] flex items-center gap-2 text-xl">
                <Bug className="text-[#D83A3A]" size={20} />
                Latest Critical Vulnerabilities
              </h3>
              <div className="flex items-center gap-4">
                 <div className="flex items-center gap-1.5">
                   <div className="w-2 h-2 rounded-full bg-[#D83A3A]" />
                   <span className="text-[10px] font-bold text-[#6B7785] uppercase">Critical</span>
                 </div>
                 <div className="flex items-center gap-1.5">
                   <div className="w-2 h-2 rounded-full bg-[#F29200]" />
                   <span className="text-[10px] font-bold text-[#6B7785] uppercase">Warning</span>
                 </div>
              </div>
            </div>

            <div className="bg-[#161C22] border border-[#1F262E] rounded-2xl overflow-hidden shadow-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#1F262E]/50 border-b border-[#1F262E]">
                    <th className="px-6 py-4 text-[10px] font-bold text-[#6B7785] uppercase tracking-widest">CVE ID</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-[#6B7785] uppercase tracking-widest text-center">Severity</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-[#6B7785] uppercase tracking-widest">Exploitation Status</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-[#6B7785] uppercase tracking-widest">Affected Product</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-[#6B7785] uppercase tracking-widest text-right">Published Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F262E]">
                  {vulnerabilities.map((vuln, idx) => (
                    <tr key={idx} className="hover:bg-[#1F262E]/30 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Fingerprint size={14} className="text-[#F29200]" />
                          <span className="text-sm font-bold text-[#E6EDF3] mono group-hover:text-[#F29200] transition-colors">{vuln.cveId}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span 
                          className="px-2.5 py-1 rounded text-[10px] font-bold uppercase border border-opacity-30"
                          style={{ 
                            color: getSeverityColor(vuln.severity),
                            backgroundColor: `${getSeverityColor(vuln.severity)}10`,
                            borderColor: `${getSeverityColor(vuln.severity)}50`
                          }}
                        >
                          {vuln.severity}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-xs text-[#9BA7B4]">
                          <AlertOctagon size={14} className={vuln.status.includes('Active') ? 'text-[#D83A3A]' : 'text-[#F29200]'} />
                          {vuln.status}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs text-[#E6EDF3] font-medium">{vuln.product}</span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2 text-xs text-[#6B7785] mono">
                          <Calendar size={12} />
                          {vuln.date}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="p-4 bg-[#1F262E]/20 text-center border-t border-[#1F262E]">
                <button className="text-[10px] font-bold text-[#6B7785] hover:text-[#F29200] uppercase tracking-widest transition-colors flex items-center gap-2 mx-auto">
                  View Full CVE Database <ExternalLink size={12} />
                </button>
              </div>
            </div>
          </div>

          {/* Section: Threat Actor Activity */}
          <div className="space-y-6">
            <div className="flex items-center justify-between px-2">
              <h3 className="font-bold text-[#E6EDF3] flex items-center gap-2 text-xl">
                <Users className="text-[#F29200]" size={20} />
                Threat Actor Activity
              </h3>
              <span className="text-[10px] font-bold text-[#6B7785] uppercase tracking-widest bg-[#1F262E] px-3 py-1 rounded-full border border-[#161C22]">
                Adversary Pulse Monitor
              </span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {actorActivity.map((actor, idx) => (
                <div key={idx} className="bg-[#161C22] border border-[#1F262E] rounded-2xl p-4 hover:border-[#F7AC00]/30 transition-all group relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                    <TrendingUp size={48} className={getActivityLevelColor(actor.level)} />
                  </div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 rounded-lg bg-[#1F262E] text-[#F29200]">
                      <Users size={18} />
                    </div>
                    <div>
                      <h4 className="font-bold text-[#E6EDF3] group-hover:text-[#F29200] transition-colors">{actor.name}</h4>
                      <div className="flex items-center gap-1.5">
                        <TrendingUp size={10} className={getActivityLevelColor(actor.level)} />
                        <span className={`text-[9px] font-bold uppercase tracking-widest ${getActivityLevelColor(actor.level)}`}>
                          {actor.level} Activity
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-3 pt-3 border-t border-[#1F262E]">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-bold text-[#6B7785] uppercase">Last Seen</span>
                      <div className="flex items-center gap-1 text-[10px] text-[#9BA7B4] mono">
                        <Eye size={10} className="text-[#6B7785]" />
                        {actor.lastSeen}
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-bold text-[#6B7785] uppercase">Primary Target</span>
                      <div className="flex items-center gap-1 text-[10px] text-[#9BA7B4]">
                        <Target size={10} className="text-[#F29200]" />
                        {actor.target}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section: IOC Intelligence Summary */}
          <div className="space-y-6">
            <div className="flex items-center justify-between px-2">
              <h3 className="font-bold text-[#E6EDF3] flex items-center gap-2 text-xl">
                <FileSearch className="text-[#F29200]" size={20} />
                IOC Intelligence Summary
              </h3>
              <span className="text-[10px] font-bold text-[#6B7785] uppercase tracking-widest bg-[#1F262E] px-3 py-1 rounded-full border border-[#161C22]">
                Global Telemetry
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {iocSummaryStats.map((stat, idx) => (
                <div key={idx} className="bg-[#161C22] p-6 rounded-2xl border border-[#1F262E] hover:border-[#F7AC00]/30 transition-all group">
                  <div className="flex justify-between items-start mb-4">
                    <div className={`p-3 rounded-xl bg-[#1F262E] group-hover:bg-[#161C22] transition-colors ${stat.color}`}>
                      <stat.icon size={22} />
                    </div>
                    <span className="text-[10px] font-bold text-[#6B7785] uppercase tracking-widest">Aggregate</span>
                  </div>
                  <h3 className="text-2xl font-bold text-[#E6EDF3] mb-1">{stat.value}</h3>
                  <p className="text-[11px] text-[#9BA7B4] font-bold uppercase tracking-tight">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Live OSINT Feed */}
          <div className="bg-[#161C22] p-6 rounded-2xl border border-[#1F262E]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-[#E6EDF3] flex items-center gap-2 text-lg">
                <Zap className="text-[#F29200]" size={20} />
                Continuous Operational Intelligence Feed
              </h3>
              <div className="flex items-center gap-2 px-3 py-1 bg-[#F29200]/10 border border-[#F29200]/20 rounded-full">
                <span className="w-2 h-2 rounded-full bg-[#2EA043] animate-pulse"></span>
                <span className="text-[10px] font-bold text-[#F29200] uppercase tracking-widest">Real-time Stream</span>
              </div>
            </div>
            
            <div className="space-y-4">
              {loading ? (
                [1, 2, 3, 4, 5].map(i => (
                  <div key={i} className="animate-pulse space-y-3 p-4 bg-[#1F262E]/50 rounded-xl">
                    <div className="h-4 bg-[#1F262E] rounded w-1/4"></div>
                    <div className="h-3 bg-[#1F262E] rounded w-full"></div>
                    <div className="h-3 bg-[#1F262E] rounded w-2/3"></div>
                  </div>
                ))
              ) : reports.length > 0 ? (
                reports.map((report, idx) => (
                  <div key={idx} className="p-6 bg-[#1F262E]/50 rounded-xl border border-[#161C22] hover:bg-[#1F262E] transition-all group border-l-4 border-l-transparent hover:border-l-[#F29200] shadow-sm">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-[10px] font-bold px-2 py-1 rounded uppercase ${
                          report.threatLevel === 'Critical' ? 'bg-[#D83A3A]/20 text-[#D83A3A]' : 
                          'bg-[#1F6FEB]/20 text-[#1F6FEB]'
                        }`}>
                          {report.threatLevel} Threat
                        </span>
                        <div className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-tighter border ${getConfidenceStyle(report.confidence)}`}>
                          <Shield size={12} fill="currentColor" fillOpacity={0.2} />
                          {report.confidence} Confidence
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-[#6B7785] mono font-medium">{report.timestamp}</span>
                        <AssetLinker type="intel" data={report} />
                      </div>
                    </div>
                    <h4 className="text-lg font-bold text-[#E6EDF3] group-hover:text-[#F29200] transition-colors mb-2">
                      {report.title}
                    </h4>
                    <p className="text-sm text-[#9BA7B4] leading-relaxed mb-4 line-clamp-3 md:line-clamp-none">
                      {report.summary}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {report.tags?.map(tag => (
                        <span key={tag} className="text-[10px] font-bold text-[#6B7785] bg-[#0F141A] px-2 py-1 rounded border border-[#1F262E]">#{tag}</span>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center h-48 text-[#6B7785] bg-[#1F262E]/30 rounded-xl border border-dashed border-[#1F262E]">
                  <RefreshCw size={32} className="mb-3 animate-spin-slow opacity-20" />
                  <p className="text-sm italic">Awaiting tactical data points...</p>
                </div>
              )}
            </div>
            <button className="mt-8 w-full py-4 bg-[#1F262E] hover:bg-[#161C22] text-[#E6EDF3] text-sm rounded-xl transition-all flex items-center justify-center gap-2 font-bold uppercase tracking-widest border border-[#161C22] hover:border-[#F29200]/50 group shadow-lg">
              Launch Extended Operational Scan <ExternalLink size={16} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>

        {/* Sidebar Console: Alerts - Kept on the right as a tactical monitor */}
        <div className="space-y-6 lg:sticky lg:top-20">
          {showAlertConsole && (
            <div className="bg-[#1F262E] border border-[#161C22] rounded-2xl overflow-hidden flex flex-col max-h-[calc(100vh-120px)] animate-in slide-in-from-right-4 duration-300 shadow-2xl">
              <div className="p-4 bg-[#161C22]/50 border-b border-[#161C22] flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="text-[#D83A3A]" size={18} />
                  <h3 className="font-bold text-sm text-[#E6EDF3] uppercase tracking-tight">Active Monitor</h3>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setShowMuteSettings(!showMuteSettings)} 
                    className={`p-1 rounded-lg transition-colors ${showMuteSettings ? 'text-[#F29200] bg-[#F29200]/10' : 'text-[#6B7785] hover:text-[#E6EDF3]'}`}
                    title="Mute Settings"
                  >
                    <VolumeX size={16} />
                  </button>
                  <button onClick={clearAlerts} className="text-[#6B7785] hover:text-[#E6EDF3] transition-colors" title="Clear All">
                    <X size={16} />
                  </button>
                </div>
              </div>

              {showMuteSettings && (
                <div className="p-4 bg-[#161C22]/80 border-b border-[#161C22] space-y-4 animate-in fade-in slide-in-from-top-2">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-[#6B7785] uppercase tracking-widest">Suppress Alerts</span>
                    </div>
                    <div className="flex gap-2">
                      <select 
                        value={muteType} 
                        onChange={(e) => setMuteType(e.target.value as any)}
                        className="bg-[#1F262E] border border-[#161C22] rounded px-2 py-1 text-[10px] text-[#9BA7B4] outline-none"
                      >
                        <option value="severity">Severity</option>
                        <option value="keyword">Keyword</option>
                      </select>
                      {muteType === 'severity' ? (
                        <select 
                          value={muteValue} 
                          onChange={(e) => setMuteValue(e.target.value)}
                          className="flex-1 bg-[#1F262E] border border-[#161C22] rounded px-2 py-1 text-[10px] text-[#9BA7B4] outline-none"
                        >
                          <option value="">Select...</option>
                          <option value="Critical">Critical</option>
                          <option value="High">High</option>
                          <option value="Warning">Warning</option>
                        </select>
                      ) : (
                        <input 
                          type="text"
                          placeholder="keyword..."
                          value={muteValue}
                          onChange={(e) => setMuteValue(e.target.value)}
                          className="flex-1 bg-[#1F262E] border border-[#161C22] rounded px-2 py-1 text-[10px] text-[#9BA7B4] outline-none"
                        />
                      )}
                      <select 
                        value={muteDuration}
                        onChange={(e) => setMuteDuration(e.target.value)}
                        className="bg-[#1F262E] border border-[#161C22] rounded px-1 py-1 text-[10px] text-[#9BA7B4] outline-none"
                      >
                        <option value="1">1h</option>
                        <option value="4">4h</option>
                        <option value="12">12h</option>
                        <option value="24">24h</option>
                      </select>
                      <button 
                        onClick={handleAddMuteRule}
                        className="bg-[#F29200] hover:bg-[#EE7F00] p-1.5 rounded text-[#E6EDF3]"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                  
                  {muteRules.length > 0 && (
                    <div className="space-y-2 border-t border-[#161C22] pt-2">
                      <span className="text-[9px] font-bold text-[#6B7785] uppercase">Active Suppression</span>
                      <div className="space-y-1">
                        {muteRules.map(rule => (
                          <div key={rule.id} className="flex items-center justify-between p-1.5 bg-[#1F262E]/50 rounded border border-[#161C22]/50">
                            <div className="flex flex-col">
                              <span className="text-[10px] font-bold text-[#E6EDF3]">{rule.type === 'severity' ? 'Sev' : 'Key'}: {rule.value}</span>
                              <span className="text-[8px] text-[#6B7785] flex items-center gap-1">
                                <Clock size={8} /> Exp: {new Date(rule.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <button onClick={() => handleDeleteMuteRule(rule.id)} className="text-[#6B7785] hover:text-[#D83A3A]">
                              <Trash2 size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
                {filteredAlerts.length === 0 ? (
                  <div className="py-20 text-center text-[#6B7785] space-y-4 opacity-50 flex flex-col items-center">
                    <ShieldCheck className="mx-auto" size={40} />
                    <p className="text-[10px] font-bold uppercase tracking-widest text-center">Threat Perimeter Baseline Maintained</p>
                  </div>
                ) : (
                  filteredAlerts.map((alert) => (
                    <div 
                      key={alert.id} 
                      className={`p-4 rounded-xl border transition-all relative group ${
                        alert.acknowledged 
                          ? 'bg-[#0F141A]/50 border-[#161C22] opacity-60' 
                          : alert.severity === 'Critical' 
                            ? 'bg-[#D83A3A]/10 border-[#D83A3A]/30' 
                            : 'bg-[#F29200]/10 border-[#F29200]/30'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-tighter ${
                          alert.severity === 'Critical' ? 'bg-[#D83A3A] text-[#E6EDF3]' : 'bg-[#F29200] text-[#E6EDF3]'
                        }`}>
                          {alert.severity}
                        </span>
                        <span className="text-[9px] text-[#6B7785] mono font-bold">{alert.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <h4 className="text-xs font-bold text-[#E6EDF3] mb-2 leading-tight">{alert.title}</h4>
                      <p className="text-[10px] text-[#9BA7B4] line-clamp-3 leading-relaxed mb-1">{alert.details}</p>
                      
                      {!alert.acknowledged && (
                        <button 
                          onClick={() => acknowledgeAlert(alert.id)}
                          className="absolute bottom-2 right-2 p-2 rounded-lg bg-[#1F262E] text-[#6B7785] hover:text-[#2EA043] hover:bg-[#161C22] transition-all opacity-0 group-hover:opacity-100 border border-[#161C22]"
                        >
                          <CheckCircle size={16} />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
              <div className="p-4 bg-[#161C22]/30 border-t border-[#161C22]">
                <button 
                  onClick={() => setShowAlertConsole(false)}
                  className="w-full text-center text-[10px] font-bold text-[#6B7785] uppercase tracking-widest py-1 hover:text-[#E6EDF3] transition-colors"
                >
                  Minimize Monitor Console
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
