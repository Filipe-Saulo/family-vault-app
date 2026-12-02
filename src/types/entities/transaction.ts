export interface Transaction {
  transactionId: number;
  description: string;
  amount: number;
  transactionDate: string;
  userId: string;
  category: {
    categoryId: number;
    description: string;
    purpose: {
      categoryPurposeId: number;
      name: string;
      code: number;
    };
  };
  transactionType: {
    transactionTypeId: number;
    name: string;
    code: number;
  };
  createdAt: string;
  updatedAt: string | null;
  // Additive API fields: missing currency means BRL. original* only when it came from a bill in another currency.
  currency?: string;
  originalAmount?: number | null;
  originalCurrency?: string | null;
  // Set when the monthly recurrence generated it (shows the "Recorrente" badge); null/missing otherwise.
  recurringTransactionId?: number | null;
}
