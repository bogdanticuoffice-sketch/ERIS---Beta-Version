
import { MuteRule, Alert } from '../types';

const STORAGE_KEY = 'sentinel_mute_rules';

export const getMuteRules = (): MuteRule[] => {
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) return [];
  const rules: MuteRule[] = JSON.parse(data);
  // Clean up expired rules on load
  const now = new Date();
  const validRules = rules.filter(r => new Date(r.expiresAt) > now);
  if (validRules.length !== rules.length) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(validRules));
  }
  return validRules;
};

export const saveMuteRule = (rule: MuteRule) => {
  const rules = getMuteRules();
  rules.push(rule);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rules));
};

export const deleteMuteRule = (id: string) => {
  const rules = getMuteRules().filter(r => r.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rules));
};

export const isAlertMuted = (alert: Alert, rules: MuteRule[]): boolean => {
  const now = new Date();
  return rules.some(rule => {
    if (new Date(rule.expiresAt) <= now) return false;
    
    if (rule.type === 'severity') {
      return alert.severity === rule.value;
    }
    
    if (rule.type === 'keyword') {
      const searchStr = (alert.title + ' ' + alert.details).toLowerCase();
      return searchStr.includes(rule.value.toLowerCase());
    }
    
    return false;
  });
};
