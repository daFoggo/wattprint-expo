// Match the backend's privacy patterns so users can remove personal data before sending.

const SEP = '[ .-]?';
const CARD_PATTERN = /(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g;
const PATTERNS = [
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/,
  /(?<!\d)0\d{11}(?!\d)/, // CCCD: 12 digits from a province code
  new RegExp(`(?<![\\d+])(?:\\+?84${SEP}|0)(?:[35789](?:${SEP}\\d){8}|2(?:${SEP}\\d){9})(?!\\d)`),
  // Digits that are personal only after a word naming them (old ID card, passport, account).
  /(?:cmnd|cccd|căn cước|chứng minh(?: nhân dân| thư)?|hộ chiếu|passport|id number)\W{0,12}[a-z]?\d{8,12}(?!\d)/iu,
  /(?:stk|số tài khoản|tài khoản(?: ngân hàng)?|account(?: number)?)\W{0,12}\d(?:[ .-]?\d){5,18}(?!\d)/iu,
];

function luhn(digits: string) {
  let total = 0;
  [...digits].reverse().forEach((c, i) => {
    const d = Number(c);
    total += i % 2 === 0 ? d : d > 4 ? d * 2 - 9 : d * 2;
  });
  return total % 10 === 0;
}

export function hasPersonalData(text: string) {
  if (PATTERNS.some((pattern) => pattern.test(text))) return true;
  for (const [card] of text.matchAll(CARD_PATTERN)) {
    if (luhn(card.replace(/\D/g, ''))) return true;
  }
  return false;
}
