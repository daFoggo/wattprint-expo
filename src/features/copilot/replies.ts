import en from '@/i18n/locales/areas/wappi.en.json';
import vi from '@/i18n/locales/areas/wappi.vi.json';

import { widgetSamples } from './mock-data';
import type { Message, Widget } from './schemas';

const suggestionKinds = ['devices', 'plan', 'compare', 'forecast'] as const;
export const suggestions = suggestionKinds.map((kind) => ({
  kind,
  en: en.suggest[kind],
  vi: vi.suggest[kind],
}));

const topics = [
  ['kpi', ['tổng điện', 'total usage']],
  ['donut', ['tỷ trọng', 'breakdown']],
  ['area', ['xu hướng', 'trend']],
  ['combo', ['so theo ngày', 'daily comparison']],
  ['table', ['bảng tiền', 'cost table']],
  ['peers', ['hộ tương tự', 'similar homes']],
  ['standby', ['điện chờ', 'standby']],
  ['watch', ['đang theo dõi', 'watches']],
  ['weather', ['thời tiết', 'weather']],
  ['links', ['đường dẫn', 'links']],
] as const satisfies readonly (readonly [Widget['kind'], readonly string[]])[];

let sequence = 0;
export function chatId() {
  return `wappi-${Date.now()}-${++sequence}`;
}

const normalize = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/[?!.,]+$/, '')
    .normalize('NFC');

export function replyTo(text: string): Message {
  const question = normalize(text);
  const kind =
    suggestions.find(({ en, vi }) => [en, vi].some((label) => normalize(label) === question))
      ?.kind ??
    topics.find(([, phrases]) => phrases.some((phrase) => question.includes(phrase)))?.[0];
  return {
    id: chatId(),
    role: 'assistant',
    text: `wappi.reply.${kind ?? 'fallback'}`,
    widgets: kind ? [widgetSamples[kind]] : [],
    at: new Date().toISOString(),
    feedback: null,
  };
}
