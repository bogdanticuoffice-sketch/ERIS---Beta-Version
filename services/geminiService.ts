
import { GoogleGenAI, Type, GenerateContentResponse, Modality } from "@google/genai";
import { IntelligenceReport, APTProfile, IoC, SearchFilters, Case, ConfidenceLevel } from "../types";

const getApiKey = (): string => {
  const key = process.env.API_KEY || process.env.GEMINI_API_KEY || "";
  if (!key) {
    console.warn("Gemini API key not found. Please set GEMINI_API_KEY in .env.local");
  }
  return key;
};

const ai = new GoogleGenAI({ apiKey: getApiKey() });

// Base instruction for sourcing intelligence from diverse OSINT channels
const OSINT_SOURCE_INSTRUCTION = `
Source intelligence strictly from:
1. Global Government Agencies (e.g., CISA, NCSC, ENISA, CERTs).
2. Specialized Cybersecurity News (e.g., BleepingComputer, The Hacker News, Dark Reading).
3. Community Discussions and Forums (Reddit r/netsec, security-focused Twitter/X threads, technical blogs).
4. Public Vulnerability Databases (CVE, NVD).

CONFIDENCE ASSESSMENT RULES:
- "Verified": Source is an official government agency or confirmed CVE.
- "High": Reported by multiple reputable security news outlets.
- "Low": Singular report from a technical blog or social media.
- "Not Verified": Rumor, unconfirmed forum leak, or obscure pastebin.
`;

export const getHotThreats = async (filters?: SearchFilters): Promise<IntelligenceReport[]> => {
  const apiKey = getApiKey();
  if (!apiKey) {
    console.error("Cannot fetch threats: API key missing");
    return [];
  }

  let prompt = `List the top 6 hottest, most critical cyber threat events reported within the last 24 hours. 
  ${OSINT_SOURCE_INSTRUCTION}
  Focus on "live" ongoing incidents, zero-day exploits, and active campaigns.
  Assign a confidence level to each based on the rules.`;
  
  if (filters?.country) prompt += ` Focus specifically on threats targeting or originating from ${filters.country}.`;
  if (filters?.industry) prompt += ` Prioritize threats affecting the ${filters.industry} industry.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            threatLevel: { type: Type.STRING, enum: ['Low', 'Medium', 'High', 'Critical'] },
            confidence: { type: Type.STRING, enum: ['Verified', 'High', 'Low', 'Not Verified'] },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
            timestamp: { type: Type.STRING },
          },
          required: ["title", "summary", "threatLevel", "confidence", "tags", "timestamp"]
        }
      }
    },
  });

  try {
    const rawText = response.text;
    const cleanText = rawText.replace(/```json|```/g, "").trim();
    const reports: IntelligenceReport[] = JSON.parse(cleanText);
    
    // Sort by confidence: Verified > High > Low > Not Verified
    const confidenceMap: Record<ConfidenceLevel, number> = {
      'Verified': 4,
      'High': 3,
      'Low': 2,
      'Not Verified': 1
    };

    const sortedReports = reports.sort((a, b) => confidenceMap[b.confidence] - confidenceMap[a.confidence]);

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (groundingChunks) {
      sortedReports.forEach(report => {
        // Normalize grounding chunks to expected source format
        report.sources = groundingChunks
          .map(chunk => {
            // Handle different possible shapes from Gemini API
            const web = (chunk as any).web || (chunk as any);
            const uri = web?.uri || web?.url || '';
            const title = web?.title || chunk?.title || 'Referenced Document';
            
            return uri ? { title, web: { uri } } : null;
          })
          .filter((s): s is { title: string; web: { uri: string } } => s !== null);
      });
    }
    
    return sortedReports;
  } catch (error) {
    console.error("Failed to parse hot threats", error);
    return [];
  }
};

export const searchIntelligence = async (query: string, filters?: SearchFilters): Promise<{ text: string; sources: any[] }> => {
  let refinedQuery = `
    STRICT REQUIREMENT: Only provide intelligence reported within the last 24 hours.
    ${OSINT_SOURCE_INSTRUCTION}
    
    Begin your response with a clear "SIGNAL CONFIDENCE" block.
    Query: ${query}
  `;
  
  if (filters?.country || filters?.industry) {
    refinedQuery = `
      Context: Search for LIVE OSINT (last 24h) relevant to ${filters?.country || 'Global'} and the ${filters?.industry || 'all'} sector(s). 
      ${OSINT_SOURCE_INSTRUCTION}
      
      Begin your response with a clear "SIGNAL CONFIDENCE" block.
      Query: ${query}
    `;
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: refinedQuery,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  return {
    text: response.text || "No response received.",
    sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
  };
};

export const trackAPT = async (aptName: string): Promise<APTProfile | null> => {
  const apiKey = getApiKey();
  if (!apiKey) {
    console.error("Cannot track APT: API key missing");
    return null;
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `
      Provide a detailed profile for APT group: ${aptName}. 
      Cross-reference current OSINT, forum discussions, and government agency reports from the last 24-48 hours.
      Include origin, targets, tools, aliases (if known), confidence level, and particularly any activities observed recently.
    `,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          origin: { type: Type.STRING },
          targetSectors: { type: Type.ARRAY, items: { type: Type.STRING } },
          tools: { type: Type.ARRAY, items: { type: Type.STRING } },
          recentActivity: { type: Type.STRING },
          aliases: { type: Type.ARRAY, items: { type: Type.STRING } },
          confidence: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
        },
        required: ["name", "origin", "targetSectors", "tools", "recentActivity"]
      }
    },
  });

  try {
    return JSON.parse(response.text.replace(/```json|```/g, ""));
  } catch (error) {
    console.error("Failed to parse APT profile", error);
    return null;
  }
};

export const extractIoCs = async (text: string): Promise<IoC[]> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: `Extract all Indicators of Compromise (IoCs) like IPs, domains, file hashes, URLs, and emails from the following text: \n\n${text}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            type: { type: Type.STRING, enum: ['IP', 'Domain', 'Hash', 'URL', 'Email'] },
            value: { type: Type.STRING },
            description: { type: Type.STRING },
          },
          required: ["type", "value", "description"]
        }
      }
    },
  });

  try {
    return JSON.parse(response.text.replace(/```json|```/g, ""));
  } catch (error) {
    return [];
  }
};

export const summarizeCaseIntelligence = async (investigation: Case): Promise<string> => {
  const prompt = `Analyze this security investigation and provide a high-level tactical summary.
  Case Title: ${investigation.title}
  Analyst Notes: ${investigation.notes}
  
  Assets:
  - Reports: ${investigation.intelReports.map(r => r.title).join(', ')}
  - Actors: ${investigation.aptProfiles.map(p => p.name).join(', ')}
  - Indicators: ${investigation.iocs.map(i => i.value).join(', ')}
  
  Focus on identifying the likely attack stage, the threat actor's objective, and immediate remediation steps.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
  });

  return response.text || "Unable to generate summary.";
};

export const predictThreatEvolution = async (profile: APTProfile): Promise<string> => {
  const prompt = `Based on the following profile and recent activities of the threat actor ${profile.name}, 
  predict their likely next tactical evolution or target sector over the next 30 days.
  
  Current Profile:
  - Origin: ${profile.origin}
  - Tools: ${profile.tools.join(', ')}
  - Recent Activity: ${profile.recentActivity}
  
  Incorporate current global geopolitical trends if relevant.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }]
    }
  });

  return response.text || "Prediction unavailable.";
};

export const generateAudioBriefing = async (text: string): Promise<string | undefined> => {
  const prompt = `Convert the following threat report into a professional analyst briefing.
  Make it concise and clear.
  
  Report: ${text}`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
};

export function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}
