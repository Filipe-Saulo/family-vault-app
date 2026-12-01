import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { ScreenHeader } from '@/components/ScreenHeader';

import { ChangePasswordContainer } from '../containers/ChangePasswordContainer';

export function ChangePasswordScreen() {
  const { t } = useTranslation();
  return (
    <SafeAreaView className="flex-1 bg-background px-4 pt-4">
      <ScreenHeader title={t('profile.changePassword')} />
      <ScrollView keyboardShouldPersistTaps="handled">
        <ChangePasswordContainer />
      </ScrollView>
    </SafeAreaView>
  );
}
