
export enum View {
  DASHBOARD = 'DASHBOARD',
  INTEL_FEED = 'INTEL_FEED',
  APT_TRACKER = 'APT_TRACKER',
  IOC_LAB = 'IOC_LAB',
  CASE_MANAGEMENT = 'CASE_MANAGEMENT',
  SETTINGS = 'SETTINGS'
}

export type ConfidenceLevel = 'Verified' | 'High' | 'Low' | 'Not Verified';

export interface IntelligenceReport {
  title: string;
  summary: string;
  threatLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  confidence: ConfidenceLevel;
  tags: string[];
  timestamp: string;
  sources: Array<{ title: string; web: { uri: string } }>;
}

export interface APTProfile {
  name: string;
  origin: string;
  targetSectors: string[];
  tools: string[];
  recentActivity: string;
  aliases?: string[];
  confidence?: 'High' | 'Medium' | 'Low';
}

export interface IoC {
  type: 'IP' | 'Domain' | 'Hash' | 'URL' | 'Email';
  value: string;
  description: string;
}

export interface ChartData {
  name: string;
  value: number;
}

export interface SearchFilters {
  country?: string;
  industry?: string;
}

export interface Alert {
  id: string;
  title: string;
  severity: 'Critical' | 'High' | 'Warning';
  timestamp: Date;
  details: string;
  acknowledged: boolean;
}

export interface Case {
  id: string;
  title: string;
  status: 'Open' | 'Investigating' | 'Resolved' | 'Closed';
  analyst: string;
  notes: string;
  createdAt: string;
  intelReports: IntelligenceReport[];
  aptProfiles: APTProfile[];
  iocs: IoC[];
}

export interface ManualAttribution {
  assetId: string; // Title for Intel, Value for IoC
  assetType: 'intel' | 'ioc';
  aptName: string;
  timestamp: string;
}

export interface MuteRule {
  id: string;
  type: 'severity' | 'keyword';
  value: string;
  expiresAt: string;
}
