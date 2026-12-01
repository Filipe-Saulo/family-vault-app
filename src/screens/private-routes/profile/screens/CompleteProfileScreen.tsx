import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { logout } from '@/lib/session';

import { ProfileEditContainer } from '../containers/ProfileEditContainer';

// Shown instead of the tabs while the account has no age (created by Google sign-in,
// which doesn't provide it). Saving refetches 'me' and the gate lets the user in.
// Rendered outside any navigator, so no ScreenHeader (it uses useNavigation).
export function CompleteProfileScreen() {
  const { t } = useTranslation();
  return (
    <SafeAreaView className="flex-1 gap-4 bg-background px-4 pt-4">
      <Text variant="h2">{t('profile.completeTitle')}</Text>
      <Text className="text-muted-foreground">{t('profile.completeHint')}</Text>
      <ProfileEditContainer />
      <Button variant="ghost" onPress={() => logout()}>
        <Text>{t('profile.signOut')}</Text>
      </Button>
    </SafeAreaView>
  );
}
