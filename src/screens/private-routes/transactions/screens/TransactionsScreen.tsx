import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { TourTarget } from '@/components/tour/TourTarget';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { TransactionsStackRoutes } from '@/navigation/private-routes/transactions-stack/transactionsRoutes';

import { VoiceEntryButton, VoiceEntryPanel } from '../components/VoiceEntryPanel';
import { RecurringTransactionsListContainer } from '../containers/RecurringTransactionsListContainer';
import { TransactionsListContainer } from '../containers/TransactionsListContainer';
import { useVoiceEntry } from '../containers/useVoiceEntry';

export function TransactionsScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<TransactionsStackRoutes>>();
  const [view, setView] = useState<'transactions' | 'recurring'>('transactions');
  const openForm = () =>
    navigation.navigate('transactionForm', view === 'recurring' ? { repeatMonthly: true } : undefined);
  const voice = useVoiceEntry(openForm);

  return (
    <SafeAreaView className="flex-1 bg-background px-4 pt-4">
      <View className="mb-4 flex-row items-center justify-between">
        <Text variant="h2">{t('transactions.title')}</Text>
        <View className="flex-row items-center gap-2">
          <TourTarget id="txVoice">
            <VoiceEntryButton status={voice.status} onPress={voice.toggle} />
          </TourTarget>
          <TourTarget id="txNew">
            <Button size="sm" onPress={openForm}>
              <Text>{view === 'recurring' ? t('recurring.new') : t('transactions.new')}</Text>
            </Button>
          </TourTarget>
        </View>
      </View>
      <VoiceEntryPanel
        status={voice.status}
        transcript={voice.transcript}
        notice={voice.notice}
        languages={voice.languages}
        lastLanguage={voice.lastLanguage}
        onChooseLanguage={voice.startIn}
        onCancelChoice={voice.cancelChoice}
        onSend={voice.send}
        onCancelListening={voice.cancelListening}
        onRestartListening={voice.restartListening}
        onOpenForm={voice.openForm}
        onDismiss={voice.dismissNotice}
      />
      <TourTarget id="txRecurring" className="mb-4 flex-row gap-2">
        <Button
          className="flex-1"
          variant={view === 'transactions' ? 'default' : 'outline'}
          onPress={() => setView('transactions')}>
          <Text>{t('transactions.tabTransactions')}</Text>
        </Button>
        <Button
          className="flex-1"
          variant={view === 'recurring' ? 'default' : 'outline'}
          onPress={() => setView('recurring')}>
          <Text>{t('transactions.tabRecurring')}</Text>
        </Button>
      </TourTarget>
      {view === 'recurring' && (
        <Text variant="muted" className="mb-3 text-sm">
          {t('recurring.intro')}
        </Text>
      )}
      {view === 'transactions' ? <TransactionsListContainer /> : <RecurringTransactionsListContainer />}
    </SafeAreaView>
  );
}
