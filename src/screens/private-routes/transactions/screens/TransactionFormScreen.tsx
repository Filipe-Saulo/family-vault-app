import type { RouteProp } from '@react-navigation/native';
import { useRoute } from '@react-navigation/native';
import { KeyboardAvoidingView, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { ScreenHeader } from '@/components/ScreenHeader';
import type { TransactionsStackRoutes } from '@/navigation/private-routes/transactions-stack/transactionsRoutes';

import { TransactionFormContainer } from '../containers/TransactionFormContainer';

export function TransactionFormScreen() {
  const { t } = useTranslation();
  const route = useRoute<RouteProp<TransactionsStackRoutes, 'transactionForm'>>();
  const transaction = route.params?.transaction;
  const recurringTransaction = route.params?.recurringTransaction;
  const startRepeating = route.params?.repeatMonthly ?? false;
  const prefill = route.params?.prefill;

  return (
    <SafeAreaView className="flex-1 bg-background px-4 pt-4">
      <ScreenHeader
        title={
          recurringTransaction
            ? t('recurring.edit')
            : transaction
              ? t('transactions.edit')
              : startRepeating
                ? t('recurring.new')
                : t('transactions.new')
        }
      />
      <KeyboardAvoidingView
        className="flex-1"
        // Android draws edge-to-edge, so the window no longer shrinks for the keyboard: pad, and scroll so the
        // monthly-repeat fields and the submit button stay reachable.
        behavior="padding">
        <ScrollView contentContainerClassName="pb-8" keyboardShouldPersistTaps="handled">
          <TransactionFormContainer
            transaction={transaction}
            recurringTransaction={recurringTransaction}
            startRepeating={startRepeating}
            prefill={prefill}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
