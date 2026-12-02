import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { TransactionFormScreen } from '@/screens/private-routes/transactions/screens/TransactionFormScreen';
import { VoiceReviewScreen } from '@/screens/private-routes/transactions/screens/VoiceReviewScreen';
import { TransactionsScreen } from '@/screens/private-routes/transactions/screens/TransactionsScreen';

import type { TransactionsStackRoutes } from './transactionsRoutes';

const Stack = createNativeStackNavigator<TransactionsStackRoutes>();

export function TransactionsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="transactions" component={TransactionsScreen} />
      <Stack.Screen name="transactionForm" component={TransactionFormScreen} />
      <Stack.Screen name="voiceReview" component={VoiceReviewScreen} />
    </Stack.Navigator>
  );
}
