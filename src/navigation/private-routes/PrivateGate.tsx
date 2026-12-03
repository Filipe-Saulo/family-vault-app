import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { CompleteProfileScreen } from '@/screens/private-routes/profile/screens/CompleteProfileScreen';
import { useMe } from '@/services/user/get-me-service';

import { PrivateTabs } from './PrivateTabs';

/** After this long on the spinner, the gate says the server is slow (an API that was asleep takes ~1 min). */
export const SLOW_SERVER_MS = 5000;

// An account without age (first Google sign-in) completes the profile before the tabs.
// If /user/me fails (offline), the tabs open as before; any later successful fetch of
// 'me' (e.g. opening the Profile) still brings the user back here.
export function PrivateGate() {
  const { t } = useTranslation();
  const { data: me, isPending, refetch } = useMe();
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    if (!isPending) return;
    const timer = setTimeout(() => setIsSlow(true), SLOW_SERVER_MS);
    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [isPending]);

  if (isPending) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-background px-8">
        <ActivityIndicator />
        {isSlow && (
          <>
            <Text className="text-center text-muted-foreground">{t('gate.slowServer')}</Text>
            <Button variant="outline" onPress={() => refetch({ cancelRefetch: true })}>
              <Text>{t('common.retry')}</Text>
            </Button>
          </>
        )}
      </View>
    );
  }
  if (me && me.age == null) return <CompleteProfileScreen />;
  return <PrivateTabs />;
}
