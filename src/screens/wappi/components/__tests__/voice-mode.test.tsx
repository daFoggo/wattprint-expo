import '@/test/wappi-mocks';

import { screen } from '@testing-library/react-native';
import { useSharedValue } from 'react-native-reanimated';

import type { VoicePhase } from '@/features/copilot/voice/use-voice-session';
import { VoiceMode } from '@/screens/wappi/components/voice-mode';
import { renderWithProviders } from '@/test/render';

function Harness(props: { phase: VoicePhase; line: string; spokenChunk?: string }) {
  const level = useSharedValue(0);
  return (
    <VoiceMode
      {...props}
      waiting={false}
      ready
      level={level}
      toggle={jest.fn()}
      endSession={jest.fn()}
    />
  );
}
const classOf = (id: string) => String(screen.getByTestId(id).props.className ?? '');
const WEIGHT = /font-(thin|light|medium|semibold|bold|extrabold)/;
const SIZE = /\btext-sm leading-5\b/;

test('the spoken chunk differs by colour only: same size, no weight change, no layout reflow', async () => {
  await renderWithProviders(
    <Harness phase="speaking" line="One two. Three four. Five six." spokenChunk="Three four." />,
  );
  for (const id of ['voice-spoken-before', 'voice-spoken-chunk', 'voice-spoken-after']) {
    expect(classOf(id)).not.toMatch(WEIGHT);
  }
  expect(classOf('voice-spoken-chunk')).toContain('text-foreground');
  expect(classOf('voice-spoken-before')).toContain('text-muted-foreground');
  expect(classOf('voice-spoken-after')).toMatch(/text-foreground\/\d+/);
  expect(classOf('voice-caption-text')).toMatch(SIZE);
});

test('the status line has the same size and weight as the caption', async () => {
  await renderWithProviders(<Harness phase="listening" line="" />);
  const status = classOf('voice-status');
  expect(status).toMatch(SIZE);
  expect(status).not.toMatch(WEIGHT);
});
