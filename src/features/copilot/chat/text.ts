type Source = { title: string; url: string };
export type AnswerSegment = string | { label: number };

export const plainText = (text: string) =>
  text.replace(/^[ \t]*(?:#+|[-*•]|\d{1,2}[.)])[ \t]+/gm, '').replace(/(\*\*|__|`)/g, '');

export function citedSegments(text: string, sources: readonly Source[] = []) {
  const cited: (Source & { n: number })[] = [];
  const seen = new Set<number>();
  const segments: AnswerSegment[] = [];
  const clean = plainText(text);
  let end = 0;
  for (const match of clean.matchAll(/[^\S\n]*\[(\d+)\]/g)) {
    if (match.index > end) segments.push(clean.slice(end, match.index));
    end = match.index + match[0].length;
    const number = Number(match[1]);
    const source = sources[number - 1];
    if (!source || seen.has(number)) continue;
    seen.add(number);
    const n = cited.length + 1;
    cited.push({ n, ...source });
    segments.push({ label: n });
  }
  if (end < clean.length) segments.push(clean.slice(end));
  return { segments, cited };
}

export function toParagraphs(segments: AnswerSegment[]) {
  const paragraphs: AnswerSegment[][] = [[]];
  for (const segment of segments) {
    if (typeof segment !== 'string') {
      paragraphs.at(-1)?.push(segment);
      continue;
    }
    for (const part of segment.split(/(\n{2,})/)) {
      if (part.startsWith('\n\n')) paragraphs.push([]);
      else if (part) paragraphs.at(-1)?.push(part);
    }
  }
  return paragraphs.filter((paragraph) => paragraph.length > 0);
}

/** A citation number as raised digits: it sits in the line like the mark in a printed text. */
export const superscript = (n: number) =>
  String(n).replace(/\d/g, (digit) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.charAt(Number(digit)));

export function outboundLabelKey(group: 'parties' | 'kinds', id: string) {
  return `wappi.sent.${group}.${id.replace(/ (\w)/g, (_, letter: string) => letter.toUpperCase())}`;
}
