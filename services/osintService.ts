import { IntelligenceReport, ConfidenceLevel, SearchFilters } from '../types';

// Configuration for OSINT sources
export interface OSINTSource {
  id: string;
  name: string;
  enabled: boolean;
  type: 'rss' | 'api' | 'rss-api';
  url?: string;
  apiKey?: string;
  apiKeyEnv?: string; // Environment variable name for API key
}

// Default sources configuration
export const DEFAULT_SOURCES: OSINTSource[] = [
  {
    id: 'cisa',
    name: 'CISA Advisories',
    enabled: true,
    type: 'rss',
    url: 'https://www.cisa.gov/news-events/cybersecurity-advisories/rss.xml'
  },
  {
    id: 'nvd',
    name: 'NVD CVE Database',
    enabled: true,
    type: 'api',
    url: 'https://services.nvd.nist.gov/rest/json/cves/2.0'
  },
  {
    id: 'github',
    name: 'GitHub Security Advisories',
    enabled: true,
    type: 'api',
    url: 'https://api.github.com/advisories'
  },
  {
    id: 'thehackernews',
    name: 'The Hacker News',
    enabled: true,
    type: 'rss',
    url: 'https://feeds.feedburner.com/TheHackersNews'
  },
  {
    id: 'bleepingcomputer',
    name: 'BleepingComputer',
    enabled: true,
    type: 'rss',
    url: 'https://www.bleepingcomputer.com/feed/'
  },
  {
    id: 'krebs',
    name: 'Krebs on Security',
    enabled: true,
    type: 'rss',
    url: 'https://krebsonsecurity.com/feed/'
  },
  {
    id: 'otx',
    name: 'AlienVault OTX',
    enabled: false, // Requires free API key
    type: 'api',
    url: 'https://otx.alienvault.com/api/v1',
    apiKeyEnv: 'OTX_API_KEY'
  }
];

// Parse RSS feed
async function parseRSSFeed(url: string): Promise<IntelligenceReport[]> {
  try {
    // Use CORS proxy for RSS feeds (in production, use a backend proxy)
    const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
    const response = await fetch(proxyUrl);
    const data = await response.json();
    
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(data.contents, 'text/xml');
    const items = xmlDoc.querySelectorAll('item');
    
    const reports: IntelligenceReport[] = [];
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    items.forEach((item, index) => {
      if (index >= 10) return; // Limit to 10 items per feed
      
      const title = item.querySelector('title')?.textContent || 'Untitled';
      const description = item.querySelector('description')?.textContent || '';
      const pubDate = item.querySelector('pubDate')?.textContent || '';
      const link = item.querySelector('link')?.textContent || '';
      
      const pubDateObj = new Date(pubDate);
      if (pubDateObj < oneDayAgo) return; // Only last 24 hours
      
      // Determine threat level from title/description
      const text = (title + ' ' + description).toLowerCase();
      let threatLevel: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
      let confidence: ConfidenceLevel = 'High';
      
      if (text.includes('critical') || text.includes('zero-day') || text.includes('0-day')) {
        threatLevel = 'Critical';
        confidence = 'Verified';
      } else if (text.includes('high') || text.includes('exploit') || text.includes('breach')) {
        threatLevel = 'High';
      } else if (text.includes('low') || text.includes('informational')) {
        threatLevel = 'Low';
      }
      
      // Extract tags
      const tags: string[] = [];
      if (text.includes('ransomware')) tags.push('ransomware');
      if (text.includes('malware')) tags.push('malware');
      if (text.includes('phishing')) tags.push('phishing');
      if (text.includes('cve')) tags.push('cve');
      if (text.includes('apt')) tags.push('apt');
      if (text.includes('vulnerability')) tags.push('vulnerability');
      
      reports.push({
        title: title.substring(0, 200),
        summary: description.substring(0, 500).replace(/<[^>]*>/g, ''), // Strip HTML
        threatLevel,
        confidence,
        tags: tags.length > 0 ? tags : ['security'],
        timestamp: pubDateObj.toISOString(),
        sources: link ? [{ title, web: { uri: link } }] : []
      });
    });
    
    return reports;
  } catch (error) {
    console.error(`Failed to parse RSS feed ${url}:`, error);
    return [];
  }
}

// Fetch from NVD CVE API
async function fetchNVDCVE(filters?: SearchFilters): Promise<IntelligenceReport[]> {
  try {
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const startDate = oneDayAgo.toISOString().split('T')[0];
    
    // NVD API - get recent CVEs
    const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?pubStartDate=${startDate}T00:00:00.000&resultsPerPage=20`;
    const response = await fetch(url);
    const data = await response.json();
    
    if (!data.vulnerabilities) return [];
    
    const reports: IntelligenceReport[] = [];
    
    data.vulnerabilities.forEach((vuln: any) => {
      const cve = vuln.cve;
      const cveId = cve.id;
      const description = cve.descriptions?.[0]?.value || 'No description available';
      
      // Get CVSS score to determine threat level
      const cvssV3 = cve.metrics?.cvssMetricV31?.[0]?.cvssData;
      const baseScore = cvssV3?.baseScore || 0;
      
      let threatLevel: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
      if (baseScore >= 9.0) threatLevel = 'Critical';
      else if (baseScore >= 7.0) threatLevel = 'High';
      else if (baseScore >= 4.0) threatLevel = 'Medium';
      else threatLevel = 'Low';
      
      const publishedDate = cve.published || new Date().toISOString();
      
      reports.push({
        title: `${cveId}: ${description.substring(0, 100)}`,
        summary: description.substring(0, 500),
        threatLevel,
        confidence: 'Verified' as ConfidenceLevel,
        tags: ['cve', 'vulnerability', ...(cve.weaknesses?.[0]?.description?.map((w: any) => w.value.toLowerCase()) || [])],
        timestamp: publishedDate,
        sources: [{
          title: `NVD: ${cveId}`,
          web: { uri: `https://nvd.nist.gov/vuln/detail/${cveId}` }
        }]
      });
    });
    
    return reports;
  } catch (error) {
    console.error('Failed to fetch NVD CVE data:', error);
    return [];
  }
}

// Fetch from GitHub Security Advisories
async function fetchGitHubAdvisories(): Promise<IntelligenceReport[]> {
  try {
    const response = await fetch('https://api.github.com/advisories?per_page=20');
    const data = await response.json();
    
    if (!Array.isArray(data)) return [];
    
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    
    const reports: IntelligenceReport[] = [];
    
    data.forEach((advisory: any) => {
      const publishedDate = new Date(advisory.published_at);
      if (publishedDate < oneDayAgo) return;
      
      const severity = advisory.severity?.toLowerCase() || 'medium';
      let threatLevel: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
      if (severity === 'critical') threatLevel = 'Critical';
      else if (severity === 'high') threatLevel = 'High';
      else if (severity === 'low') threatLevel = 'Low';
      
      reports.push({
        title: `${advisory.ghsa_id}: ${advisory.summary}`,
        summary: advisory.description?.substring(0, 500) || advisory.summary,
        threatLevel,
        confidence: 'High' as ConfidenceLevel,
        tags: ['github', 'advisory', ...(advisory.ecosystem ? [advisory.ecosystem.toLowerCase()] : [])],
        timestamp: publishedDate.toISOString(),
        sources: [{
          title: `GitHub Advisory: ${advisory.ghsa_id}`,
          web: { uri: advisory.html_url }
        }]
      });
    });
    
    return reports;
  } catch (error) {
    console.error('Failed to fetch GitHub advisories:', error);
    return [];
  }
}

// Get enabled sources from localStorage or use defaults
function getEnabledSources(): OSINTSource[] {
  const stored = localStorage.getItem('eris_osint_sources');
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      return parsed.map((s: OSINTSource) => ({
        ...s,
        enabled: s.enabled !== false // Default to enabled if not specified
      }));
    } catch (e) {
      console.error('Failed to parse stored sources config', e);
    }
  }
  return DEFAULT_SOURCES.filter(s => s.enabled);
}

// Save sources configuration
export function saveSourcesConfig(sources: OSINTSource[]): void {
  localStorage.setItem('eris_osint_sources', JSON.stringify(sources));
}

// Get sources configuration
export function getSourcesConfig(): OSINTSource[] {
  const stored = localStorage.getItem('eris_osint_sources');
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      console.error('Failed to parse stored sources config', e);
    }
  }
  return DEFAULT_SOURCES;
}

// Main function to fetch intelligence from all enabled sources
export async function getHotThreatsFromOSINT(filters?: SearchFilters): Promise<IntelligenceReport[]> {
  const sources = getEnabledSources();
  const allReports: IntelligenceReport[] = [];
  
  // Fetch from all enabled sources in parallel
  const promises = sources.map(async (source) => {
    try {
      if (source.type === 'rss') {
        return await parseRSSFeed(source.url!);
      } else if (source.type === 'api') {
        if (source.id === 'nvd') {
          return await fetchNVDCVE(filters);
        } else if (source.id === 'github') {
          return await fetchGitHubAdvisories();
        }
        // Add more API sources here
      }
      return [];
    } catch (error) {
      console.error(`Failed to fetch from ${source.name}:`, error);
      return [];
    }
  });
  
  const results = await Promise.all(promises);
  results.forEach(reports => allReports.push(...reports));
  
  // Sort by timestamp (newest first) and limit to top 20
  return allReports
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 20);
}

// Search intelligence across sources
export async function searchIntelligenceFromOSINT(query: string, filters?: SearchFilters): Promise<{ text: string; sources: Array<{ title: string; web: { uri: string } }> }> {
  const reports = await getHotThreatsFromOSINT(filters);
  
  // Filter reports that match the query
  const queryLower = query.toLowerCase();
  const matchingReports = reports.filter(r => 
    r.title.toLowerCase().includes(queryLower) ||
    r.summary.toLowerCase().includes(queryLower) ||
    r.tags.some(t => t.toLowerCase().includes(queryLower))
  );
  
  if (matchingReports.length === 0) {
    return {
      text: `No intelligence found matching "${query}" in the last 24 hours from enabled OSINT sources.`,
      sources: []
    };
  }
  
  // Build summary text
  const summary = matchingReports.map(r => 
    `[${r.threatLevel.toUpperCase()}] ${r.title}\n${r.summary}\nConfidence: ${r.confidence}\n`
  ).join('\n---\n\n');
  
  const allSources = matchingReports.flatMap(r => r.sources);
  
  return {
    text: `Found ${matchingReports.length} intelligence report(s) matching "${query}":\n\n${summary}`,
    sources: allSources
  };
}
