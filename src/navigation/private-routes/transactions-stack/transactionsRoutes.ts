import type { RecurringTransaction } from '@/types/entities/recurring-transaction';
import type { Transaction } from '@/types/entities/transaction';

export type TransactionsStackRoutes = {
  transactions: undefined;
  transactionForm: { transaction?: Transaction; recurringTransaction?: RecurringTransaction } | undefined;
};
