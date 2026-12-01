import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { ScreenHeader } from '@/components/ScreenHeader';

import { McpTokensContainer } from '../containers/McpTokensContainer';

export function McpTokensScreen() {
  const { t } = useTranslation();
  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView contentContainerClassName="px-4 pb-8 pt-4" keyboardShouldPersistTaps="handled">
        <ScreenHeader title={t('profile.mcpTokens')} />
        <McpTokensContainer />
      </ScrollView>
    </SafeAreaView>
  );
}
