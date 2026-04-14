import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

export function formatGeneration(gen: string, lang: string) {
  if (!gen) return '';
  if (lang === 'JP') {
    return gen.replace('기생', '期生');
  }
  if (lang === 'EN') {
    const numMatch = gen.match(/^(\d+(\.\d+)?)/);
    if (numMatch) {
      const numStr = numMatch[1];
      const num = parseFloat(numStr);
      let suffix = 'th';
      if (Number.isInteger(num)) {
        const lastDigit = num % 10;
        const lastTwoDigits = num % 100;
        if (lastTwoDigits < 11 || lastTwoDigits > 13) {
          if (lastDigit === 1) suffix = 'st';
          else if (lastDigit === 2) suffix = 'nd';
          else if (lastDigit === 3) suffix = 'rd';
        }
      }
      return `${numStr}${suffix} Generation`;
    }
    return gen.replace('기생', ' Generation');
  }
  return gen;
}

export function getMemberName(member: any, lang: string) {
  if (!member) return '';
  if (member.names && member.names[lang]) {
    return member.names[lang];
  }
  return member.name;
}

export function getTranslatedEventType(type: string, lang: string) {
  const translations: Record<string, Record<string, string>> = {
    '온라인': { KR: '온라인', JP: 'オンライン', EN: 'Online' },
    '오프라인': { KR: '오프라인', JP: 'オフライン', EN: 'Offline' },
    '이벤트': { KR: '이벤트', JP: 'イベント', EN: 'Event' },
    '콘서트': { KR: '콘서트', JP: 'コンサート', EN: 'Concert' },
    '극장 공연': { KR: '극장 공연', JP: '劇場公演', EN: 'Theater' },
    'TEAM_MEMBER': { KR: '멤버', JP: 'メンバー', EN: 'Member' },
    'TEAM_TRAINEE': { KR: '연구생', JP: '研究生', EN: 'Trainee' },
    'TEAM_S': { KR: '팀S', JP: 'チームS', EN: 'Team S' },
    'TEAM_K2': { KR: '팀KⅡ', JP: 'チームKⅡ', EN: 'Team KII' },
    'TEAM_E': { KR: '팀E', JP: 'チームE', EN: 'Team E' },
    'TEAM_H': { KR: '팀H', JP: 'チームH', EN: 'Team H' },
    'TEAM_K4': { KR: '팀KⅣ', JP: 'チームKⅣ', EN: 'Team KIV' },
  };
  return translations[type]?.[lang] || type;
}

export function getTranslatedGroupName(group: string, lang: string) {
  const translations: Record<string, Record<string, string>> = {
    'AKB48': { KR: 'AKB48', JP: 'AKB48', EN: 'AKB48' },
    'SKE48': { KR: 'SKE48', JP: 'SKE48', EN: 'SKE48' },
    'NMB48': { KR: 'NMB48', JP: 'NMB48', EN: 'NMB48' },
    'HKT48': { KR: 'HKT48', JP: 'HKT48', EN: 'HKT48' },
    'NGT48': { KR: 'NGT48', JP: 'NGT48', EN: 'NGT48' },
    'STU48': { KR: 'STU48', JP: 'STU48', EN: 'STU48' },
  };
  return translations[group]?.[lang] || group;
}
