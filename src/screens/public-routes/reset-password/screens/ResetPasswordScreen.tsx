import { useNavigation } from '@react-navigation/native';
import { KeyboardAvoidingView, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

import { ResetPasswordContainer } from '../containers/ResetPasswordContainer';

export function ResetPasswordScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        className="flex-1"
        // Android draws edge-to-edge (SDK 57), so the window no longer shrinks for the keyboard: pad on both.
        behavior="padding">
        <ScrollView contentContainerClassName="grow justify-center px-6" keyboardShouldPersistTaps="handled">
          <Text variant="h1" className="mb-8">
            {t('resetPassword.submit')}
          </Text>

          <ResetPasswordContainer />

          <Button variant="link" className="mt-4" onPress={() => navigation.navigate('login' as never)}>
            <Text>{t('common.backToLogin')}</Text>
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
