
import { ManualAttribution } from '../types';

const STORAGE_KEY = 'sentinel_attributions';

export const getAttributions = (): ManualAttribution[] => {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
};

export const saveAttribution = (attr: ManualAttribution) => {
  const all = getAttributions();
  // Prevent duplicates
  const exists = all.some(a => a.assetId === attr.assetId && a.aptName === attr.aptName);
  if (exists) return;
  
  all.push(attr);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
};

export const removeAttribution = (assetId: string, aptName: string) => {
  const all = getAttributions().filter(a => !(a.assetId === assetId && a.aptName === aptName));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
};

export const getAttributionsByAsset = (assetId: string): ManualAttribution[] => {
  return getAttributions().filter(a => a.assetId === assetId);
};

export const getAttributionsByActor = (aptName: string): ManualAttribution[] => {
  return getAttributions().filter(a => a.aptName === aptName);
};

export const KNOWN_ACTORS = ['APT28', 'Lazarus Group', 'Sandworm', 'REvil', 'Volt Typhoon', 'Fancy Bear', 'Cozy Bear', 'Wicked Panda', 'Mustang Panda', 'BlackCat'];
