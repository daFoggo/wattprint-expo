import { replyTo, suggestions } from './replies';

test.each([
  [suggestions[0], 'devices'],
  [suggestions[1], 'plan'],
  [suggestions[2], 'compare'],
  [suggestions[3], 'forecast'],
] as const)('answers suggestion %s in both languages', (suggestion, kind) => {
  expect(replyTo(`  ${suggestion.vi.toUpperCase()} `).widgets[0]?.kind).toBe(kind);
  expect(replyTo(suggestion.en).widgets[0]?.kind).toBe(kind);
});

test('returns the fallback for unrelated questions', () => {
  expect(replyTo('Tell me a joke')).toMatchObject({ text: 'wappi.reply.fallback', widgets: [] });
});
