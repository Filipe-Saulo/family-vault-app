import type { RecurringTransaction } from '@/types/entities/recurring-transaction';
import type { Transaction } from '@/types/entities/transaction';
import type { InterpretedItem, TransactionFormPrefill } from '@/services/assistant/voice-item';

export type TransactionsStackRoutes = {
  transactions: undefined;
  // repeatMonthly opens a new transaction with "Repeat every month" already on (from the Recurring view).
  // prefill fills a new entry with what the voice entry understood (the user is editing a card).
  transactionForm:
    | {
        transaction?: Transaction;
        recurringTransaction?: RecurringTransaction;
        repeatMonthly?: boolean;
        prefill?: TransactionFormPrefill;
      }
    | undefined;
  // Voice entry: one card per proposal of the assistant, saved one by one.
  voiceReview: { items: InterpretedItem[]; unrecognized: string | null };
};
