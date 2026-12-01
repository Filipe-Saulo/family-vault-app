import { useNavigation } from '@react-navigation/native';
import { KeyboardAvoidingView, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

import { RegisterCodeContainer } from '../containers/RegisterCodeContainer';

export function RegisterCodeScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        className="flex-1"
        // Android draws edge-to-edge (SDK 57), so the window no longer shrinks for the keyboard: pad on both.
        behavior="padding">
        <ScrollView contentContainerClassName="grow justify-center px-6 py-8" keyboardShouldPersistTaps="handled">
          <Text variant="h1" className="mb-8">
            {t('registerCode.title')}
          </Text>

          <RegisterCodeContainer />

          <Button variant="link" className="mt-4" onPress={() => navigation.goBack()}>
            <Text>{t('registerCode.fixData')}</Text>
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
