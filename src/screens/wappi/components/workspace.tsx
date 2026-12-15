import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import type { Home } from '@/features/household/schemas';

import { ChatList } from './chat-list';
import { Composer } from './composer';
import { Greeting } from './greeting';
import { RecordingBar } from './recording-bar';
import { useWappiActions, useWappiState, WappiProvider } from './wappi-provider';
import { WorkspaceBody } from './workspace-body';
import { WorkspaceComposer } from './workspace-composer';
import { WorkspaceHeader } from './workspace-header';
import { WorkspaceSheets } from './workspace-sheets';

function WorkspaceShell() {
  const state = useWappiState();
  const actions = useWappiActions();

  return (
    <View testID="wappi-screen" className="bg-background flex-1">
      <WorkspaceHeader />
      <Animated.View className="flex-1" style={state.scroll.lifted}>
        <WorkspaceBody>{state.messages.length === 0 ? <Greeting /> : <ChatList />}</WorkspaceBody>
      </Animated.View>
      {state.consent === 'granted' ? (
        <WorkspaceComposer>
          {state.recording ? (
            <RecordingBar
              stage={state.recording}
              seconds={state.seconds}
              cancel={actions.stopVoice}
              submit={actions.submitRecording}
            />
          ) : (
            <Composer
              draft={state.draft}
              setDraft={actions.setDraft}
              lang={actions.meta.lang}
              online={state.online}
              mode={state.replying ? 'replying' : state.cannotSend ? 'blocked' : 'idle'}
              send={(text) => actions.sendQuestion(text, false, true)}
              stop={actions.stopReply}
              record={actions.startRecording}
            />
          )}
        </WorkspaceComposer>
      ) : (
        <View style={{ height: actions.meta.tabBarSpace }} />
      )}
      <WorkspaceSheets />
    </View>
  );
}

export function WappiWorkspace({ home }: { home: Home }) {
  return (
    <WappiProvider home={home}>
      <WorkspaceShell />
    </WappiProvider>
  );
}
