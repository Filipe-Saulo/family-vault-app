export interface DashboardSummary {
  // Additive API fields: missing currency means BRL, missing approximate means false.
  currency?: string;
  approximate?: boolean;
  totalIncome: number;
  totalExpense: number;
  balance: number;
  byCategory: {
    categoryId: number;
    categoryDescription: string;
    transactionTypeId: number;
    transactionTypeCode: number;
    transactionTypeName: string;
    total: number;
  }[];
}
