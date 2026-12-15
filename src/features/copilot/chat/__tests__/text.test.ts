import {
  citedSegments,
  outboundLabelKey,
  plainText,
  toParagraphs,
} from '@/features/copilot/chat/text';

test('uses each valid citation once in order of first mention', () => {
  const sources = ['first', 'second', 'third'].map((title) => ({ title, url: '/' + title }));
  const { segments, cited } = citedSegments('**Total** [3] [3] [99]. More [1].', sources);
  expect(segments).toEqual(['Total', { label: 1 }, '. More', { label: 2 }, '.']);
  expect(cited).toEqual([
    { n: 1, ...sources[2] },
    { n: 2, ...sources[0] },
  ]);
});

test('cleans Markdown and keeps citations grouped with their paragraphs', () => {
  expect(plainText('## Today\n- **Cost**\n2026. `value`')).toBe('Today\nCost\n2026. value');
  expect(toParagraphs(['one\n\nTwo', { label: 1 }, '\n\nThree'])).toEqual([
    ['one'],
    ['Two', { label: 1 }],
    ['Three'],
  ]);
});

test('maps outbound labels to the existing translation keys', () => {
  expect(outboundLabelKey('parties', 'home member')).toBe('wappi.sent.parties.homeMember');
  expect(outboundLabelKey('kinds', 'meter reading')).toBe('wappi.sent.kinds.meterReading');
});
