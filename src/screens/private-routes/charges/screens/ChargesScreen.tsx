import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/text';

import { ChargesContainer } from '../containers/ChargesContainer';

export function ChargesScreen() {
  const { t } = useTranslation();
  return (
    <SafeAreaView className="flex-1 bg-background px-4 pt-4">
      <Text variant="h2" className="mb-4">
        {t('charges.title')}
      </Text>
      <ChargesContainer />
    </SafeAreaView>
  );
}
