import type { RouteProp } from '@react-navigation/native';
import { useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { ScreenHeader } from '@/components/ScreenHeader';
import type { TransactionsStackRoutes } from '@/navigation/private-routes/transactions-stack/transactionsRoutes';

import { VoiceReviewContainer } from '../containers/VoiceReviewContainer';

export function VoiceReviewScreen() {
  const { t } = useTranslation();
  const { items, unrecognized } = useRoute<RouteProp<TransactionsStackRoutes, 'voiceReview'>>().params;

  return (
    <SafeAreaView className="flex-1 bg-background px-4 pt-4">
      <ScreenHeader title={t('voice.review.title')} />
      <VoiceReviewContainer items={items} unrecognized={unrecognized} />
    </SafeAreaView>
  );
}
