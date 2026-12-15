import { useLocalSearchParams } from 'expo-router';

import { firstParam } from '@/lib/route-params';
import { VoiceScreen as WappiVoice } from '@/screens/wappi/voice-screen';

export default function VoiceRoute() {
  const { home, conversation } = useLocalSearchParams<{
    home?: string | string[];
    conversation?: string | string[];
  }>();
  return <WappiVoice linkedHome={firstParam(home)} linkedConversation={firstParam(conversation)} />;
}
