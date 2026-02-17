
import { Case, IntelligenceReport, APTProfile, IoC } from '../types';

const STORAGE_KEY = 'sentinel_cases';

export const getCases = (): Case[] => {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveCase = (newCase: Case) => {
  const cases = getCases();
  const index = cases.findIndex(c => c.id === newCase.id);
  if (index >= 0) {
    cases[index] = newCase;
  } else {
    cases.push(newCase);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
};

export const deleteCase = (id: string) => {
  const cases = getCases().filter(c => c.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
};

export const addAssetToCase = (caseId: string, asset: { type: 'intel' | 'apt' | 'ioc', data: any }) => {
  const cases = getCases();
  const target = cases.find(c => c.id === caseId);
  if (!target) return;

  switch (asset.type) {
    case 'intel':
      if (!target.intelReports.some(r => r.title === asset.data.title)) {
        target.intelReports.push(asset.data);
      }
      break;
    case 'apt':
      if (!target.aptProfiles.some(p => p.name === asset.data.name)) {
        target.aptProfiles.push(asset.data);
      }
      break;
    case 'ioc':
      if (!target.iocs.some(i => i.value === asset.data.value)) {
        target.iocs.push(asset.data);
      }
      break;
  }
  saveCase(target);
};
