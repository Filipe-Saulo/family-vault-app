import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { ScreenHeader } from '@/components/ScreenHeader';

import { ProfileEditContainer } from '../containers/ProfileEditContainer';

export function ProfileEditScreen() {
  const { t } = useTranslation();
  return (
    <SafeAreaView className="flex-1 bg-background px-4 pt-4">
      <ScreenHeader title={t('profile.edit')} />
      <ProfileEditContainer />
    </SafeAreaView>
  );
}
