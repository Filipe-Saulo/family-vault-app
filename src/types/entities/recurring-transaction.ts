export type RecurringDayRule = 'FixedDay' | 'BusinessDay';
export type RecurringStatus = 'Active' | 'Paused' | 'Ended';
export type RecurringPausedReason = 'CategoryUnavailable';

// Same nested shapes as Transaction (category with purpose, transactionType).
export interface RecurringTransaction {
  recurringTransactionId: number;
  userId: string;
  description: string;
  amount: number;
  currency?: string;
  dayRule: RecurringDayRule;
  // FixedDay 1-31, BusinessDay 1-20.
  dayValue: number;
  startDate: string;
  endDate: string | null;
  status: RecurringStatus;
  pausedReason?: RecurringPausedReason | null;
  nextOccurrenceDate: string | null;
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
}
