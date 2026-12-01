import { ActivityIndicator, View } from 'react-native';

import { CompleteProfileScreen } from '@/screens/private-routes/profile/screens/CompleteProfileScreen';
import { useMe } from '@/services/user/get-me-service';

import { PrivateTabs } from './PrivateTabs';

// An account without age (first Google sign-in) completes the profile before the tabs.
// If /user/me fails (offline), the tabs open as before; any later successful fetch of
// 'me' (e.g. opening the Profile) still brings the user back here.
export function PrivateGate() {
  const { data: me, isPending } = useMe();
  if (isPending) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }
  if (me && me.age == null) return <CompleteProfileScreen />;
  return <PrivateTabs />;
}
