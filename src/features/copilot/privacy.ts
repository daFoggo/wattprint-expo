// Match the backend's privacy patterns so users can remove or mask personal data before sending.

export type PersonalKind = 'email' | 'card' | 'id' | 'phone' | 'account';

const SEP = '[ .-]?';
const PATTERNS: [PersonalKind, RegExp][] = [
  ['email', /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g],
  ['card', /(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g],
  ['id', /(?<!\d)0\d{11}(?!\d)/g],
  [
    'phone',
    new RegExp(
      `(?<![\\d+])(?:\\+?84${SEP}|0)(?:[35789](?:${SEP}\\d){8}|2(?:${SEP}\\d){9})(?!\\d)`,
      'g',
    ),
  ],
  // Digits that are personal only after a word naming them (old ID card, passport, account).
  [
    'id',
    /(?:cmnd|cccd|căn cước|chứng minh(?: nhân dân| thư)?|hộ chiếu|passport|id number)\W{0,12}([a-z]?\d{8,12})(?!\d)/giu,
  ],
  [
    'account',
    /(?:stk|số tài khoản|tài khoản(?: ngân hàng)?|account(?: number)?)\W{0,12}(\d(?:[ .-]?\d){5,18})(?!\d)/giu,
  ],
];

const labels: Record<'en' | 'vi', Record<PersonalKind, string>> = {
  en: {
    email: 'email',
    card: 'card number',
    id: 'ID number',
    phone: 'phone number',
    account: 'account number',
  },
  vi: {
    email: 'email',
    card: 'số thẻ',
    id: 'số giấy tờ',
    phone: 'số điện thoại',
    account: 'số tài khoản',
  },
};

function luhn(digits: string) {
  let total = 0;
  [...digits].reverse().forEach((char, index) => {
    const digit = Number(char);
    total += index % 2 === 0 ? digit : digit > 4 ? digit * 2 - 9 : digit * 2;
  });
  return total % 10 === 0;
}

export function redactPersonal(
  text: string,
  lang: 'en' | 'vi',
): { text: string; found: PersonalKind[] } {
  const found = new Set<PersonalKind>();
  let next = text;
  for (const [kind, pattern] of PATTERNS) {
    next = next.replace(pattern, (match: string, group: unknown) => {
      const value = typeof group === 'string' ? group : match;
      if (kind === 'card' && !luhn(value.replace(/\D/g, ''))) return match;
      found.add(kind);
      return match.replace(value, `[${labels[lang][kind]}]`);
    });
  }
  return { text: next, found: [...found].sort() };
}

export function hasPersonalData(text: string) {
  return redactPersonal(text, 'en').found.length > 0;
}

export function redactPersonalData(text: string, lang: 'en' | 'vi') {
  return redactPersonal(text, lang).text;
}
