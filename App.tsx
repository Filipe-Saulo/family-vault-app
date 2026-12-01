import './global.css';
import 'react-native-gesture-handler';
import '@/i18n';

import { PortalHost } from '@rn-primitives/portal';
import { QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { NoticeDialog } from '@/components/NoticeDialog';
import { SystemBars } from '@/components/SystemBars';
import { Tutorial } from '@/components/Tutorial';
import { queryClient } from '@/lib/react-query/react-query-client';
import { Routes } from '@/navigation/Routes';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <Routes />
        <Tutorial />
        <NoticeDialog />
        <PortalHost />
        <SystemBars />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
