import type { TFunction } from 'i18next';

const parties = {
  openrouter: 'wappi.sent.parties.openrouter',
  openweather: 'wappi.sent.parties.openweather',
  telegram: 'wappi.sent.parties.telegram',
  smtp: 'wappi.sent.parties.smtp',
  former: 'wappi.sent.parties.former',
} as const;

const kinds = {
  question: 'wappi.sent.kinds.question',
  conversation: 'wappi.sent.kinds.conversation',
  'tool results': 'wappi.sent.kinds.toolResults',
  'home numbers': 'wappi.sent.kinds.homeNumbers',
  'voice recording': 'wappi.sent.kinds.voiceRecording',
  'answer text': 'wappi.sent.kinds.answerText',
  'province location': 'wappi.sent.kinds.provinceLocation',
  rating: 'wappi.sent.kinds.rating',
  answer: 'wappi.sent.kinds.answer',
  'email address': 'wappi.sent.kinds.emailAddress',
  alert: 'wappi.sent.kinds.alert',
  'weekly summary': 'wappi.sent.kinds.weeklySummary',
} as const;

export function outboundLabel(group: 'parties' | 'kinds', id: string, t: TFunction): string {
  if (group === 'parties') {
    return t(Object.hasOwn(parties, id) ? parties[id as keyof typeof parties] : parties.former);
  }
  return Object.hasOwn(kinds, id) ? t(kinds[id as keyof typeof kinds]) : id;
}
