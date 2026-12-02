import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { TransactionsStackRoutes } from '@/navigation/private-routes/transactions-stack/transactionsRoutes';

import { RecurringTransactionsListContainer } from '../containers/RecurringTransactionsListContainer';
import { TransactionsListContainer } from '../containers/TransactionsListContainer';

export function TransactionsScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<TransactionsStackRoutes>>();
  const [view, setView] = useState<'transactions' | 'recurring'>('transactions');

  return (
    <SafeAreaView className="flex-1 bg-background px-4 pt-4">
      <View className="mb-4 flex-row items-center justify-between">
        <Text variant="h2">{t('transactions.title')}</Text>
        <Button size="sm" onPress={() => navigation.navigate('transactionForm', undefined)}>
          <Text>{t('transactions.new')}</Text>
        </Button>
      </View>
      <View className="mb-4 flex-row gap-2">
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
      </View>
      {view === 'transactions' ? <TransactionsListContainer /> : <RecurringTransactionsListContainer />}
    </SafeAreaView>
  );
}
