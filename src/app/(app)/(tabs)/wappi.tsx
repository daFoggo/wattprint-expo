import { useLocalSearchParams } from 'expo-router';

import { firstParam } from '@/lib/route-params';
import { WappiScreen } from '@/screens/wappi/wappi-screen';

export default function WappiRoute() {
  const { conversationId } = useLocalSearchParams<{ conversationId?: string | string[] }>();
  return <WappiScreen linkedConversation={firstParam(conversationId)} />;
}
