import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigation } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import { dayOfDate } from '@/schemas/services/transaction/recurring-transaction-request-schema';
import {
  transactionFormSchema,
  type TransactionFormSchema,
} from '@/schemas/services/transaction/transaction-form-schema';
import { useCategoriesLookup } from '@/services/category/lookup-categories-service';
import { useCreateRecurringTransaction } from '@/services/recurring-transaction/create-recurring-transaction-service';
import { useUpdateRecurringTransaction } from '@/services/recurring-transaction/update-recurring-transaction-service';
import { useCreateTransaction } from '@/services/transaction/create-transaction-service';
import { useUpdateTransaction } from '@/services/transaction/update-transaction-service';
import { useTransactionTypes } from '@/services/transaction-type/list-transaction-types-service';
import type { TransactionFormPrefill } from '@/services/assistant/voice-item';
import { useAuthStore } from '@/store/authStore';
import type { RecurringTransaction } from '@/types/entities/recurring-transaction';
import type { Transaction } from '@/types/entities/transaction';

import { TransactionForm } from '../components/TransactionForm';

interface TransactionFormContainerProps {
  transaction?: Transaction;
  recurringTransaction?: RecurringTransaction;
  startRepeating?: boolean;
  // Values from the voice entry (editing a card): fills a new entry, never an edit.
  prefill?: TransactionFormPrefill;
}

export function TransactionFormContainer({
  transaction,
  recurringTransaction,
  startRepeating = false,
  prefill,
}: TransactionFormContainerProps) {
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.userId);

  const { data: categoriesLookup } = useCategoriesLookup();
  const { data: transactionTypes } = useTransactionTypes(true);
  const categories = categoriesLookup ?? [];

  const { mutate: createTransaction, isPending: isCreating, error: createError } = useCreateTransaction();
  const { mutate: updateTransaction, isPending: isUpdating, error: updateError } = useUpdateTransaction();
  const {
    mutate: createRecurring,
    isPending: isCreatingRecurring,
    error: createRecurringError,
  } = useCreateRecurringTransaction();
  const {
    mutate: updateRecurring,
    isPending: isUpdatingRecurring,
    error: updateRecurringError,
  } = useUpdateRecurringTransaction();

  const mode = recurringTransaction ? 'edit-recurring' : transaction ? 'edit' : 'create';
  // Once the user types the day, the default (day of the chosen date) stops overwriting it.
  const dayValueTouched = useRef(Boolean(recurringTransaction) || Boolean(prefill?.dayValue));

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<TransactionFormSchema>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: {
      categoryId: (transaction ?? recurringTransaction)?.category.categoryId ?? prefill?.categoryId,
      transactionTypeId:
        (transaction ?? recurringTransaction)?.transactionType.transactionTypeId ?? prefill?.transactionTypeId,
      description: (transaction ?? recurringTransaction)?.description ?? prefill?.description ?? '',
      amount: (transaction ?? recurringTransaction)?.amount ?? prefill?.amount,
      transactionDate:
        transaction?.transactionDate.slice(0, 10) ??
        recurringTransaction?.startDate.slice(0, 10) ??
        prefill?.transactionDate ??
        '',
      repeatMonthly: Boolean(recurringTransaction) || (!transaction && startRepeating),
      dayRule: recurringTransaction?.dayRule ?? prefill?.dayRule ?? 'FixedDay',
      dayValue: recurringTransaction?.dayValue ?? prefill?.dayValue,
      endDate: recurringTransaction?.endDate?.slice(0, 10) ?? prefill?.endDate,
    },
  });

  const categoryId = useWatch({ control, name: 'categoryId' });
  const transactionTypeId = useWatch({ control, name: 'transactionTypeId' });
  const amount = useWatch({ control, name: 'amount' });
  const transactionDate = useWatch({ control, name: 'transactionDate' });
  const repeatMonthly = useWatch({ control, name: 'repeatMonthly' });
  const dayRule = useWatch({ control, name: 'dayRule' });

  const canSubmit = Boolean(categoryId) && Boolean(transactionTypeId) && Boolean(amount) && Boolean(transactionDate);

  const selectedCategory = categories.find((c) => c.categoryId === categoryId);

  // Filter the type options to those whose Code matches the selected category's
  // Purpose.Code - the API rejects a mismatched pair on create/update.
  const transactionTypeOptions = selectedCategory
    ? (transactionTypes ?? []).filter((type) => type.code === selectedCategory.purpose.code)
    : (transactionTypes ?? []);

  useEffect(() => {
    const stillValid = transactionTypeOptions.some((t) => t.transactionTypeId === transactionTypeId);
    if (transactionTypeId && !stillValid) {
      setValue('transactionTypeId', undefined as never);
    }
    // Auto-fill when the category leaves exactly one valid type - the user only
    // has to pick manually when the purpose is genuinely ambiguous.
    if (transactionTypeOptions.length === 1 && transactionTypeOptions[0].transactionTypeId !== transactionTypeId) {
      setValue('transactionTypeId', transactionTypeOptions[0].transactionTypeId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId, categories.length, transactionTypes]);

  // Repeating on a fixed day defaults to the day of the chosen date, until the user types another.
  useEffect(() => {
    if (mode !== 'create' || !repeatMonthly || dayRule !== 'FixedDay' || dayValueTouched.current) return;
    setValue('dayValue', dayOfDate(transactionDate));
  }, [mode, repeatMonthly, dayRule, transactionDate, setValue]);

  const handleDayRuleChange = (nextRule: 'FixedDay' | 'BusinessDay') => {
    if (nextRule === dayRule) return;
    dayValueTouched.current = false;
    setValue('dayRule', nextRule);
    setValue('dayValue', nextRule === 'FixedDay' ? dayOfDate(transactionDate) : undefined);
  };

  const onSubmit = handleSubmit((values) => {
    const onSuccess = () => {
      // A new recurrence makes the API post the first occurrence, so the transaction lists change too.
      queryClient.invalidateQueries({ queryKey: ['recurringTransactions'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary'] });
      navigation.goBack();
    };

    if (recurringTransaction || (!transaction && values.repeatMonthly)) {
      const payload = {
        categoryId: values.categoryId,
        transactionTypeId: values.transactionTypeId,
        description: values.description,
        amount: values.amount,
        dayRule: values.dayRule,
        dayValue: values.dayValue as number,
        startDate: values.transactionDate,
        endDate: values.endDate || undefined,
      };
      if (recurringTransaction) {
        updateRecurring(
          { recurringTransactionId: recurringTransaction.recurringTransactionId, payload },
          { onSuccess }
        );
      } else {
        // Only the recurrence is created: the API generates the occurrence, never a loose transaction too.
        createRecurring({ ...payload, userId: userId ?? undefined }, { onSuccess });
      }
    } else if (transaction) {
      updateTransaction(
        {
          transactionId: transaction.transactionId,
          payload: {
            categoryId: values.categoryId,
            transactionTypeId: values.transactionTypeId,
            description: values.description,
            amount: values.amount,
            transactionDate: values.transactionDate,
          },
        },
        { onSuccess }
      );
    } else {
      createTransaction(
        {
          userId: userId ?? undefined,
          categoryId: values.categoryId,
          transactionTypeId: values.transactionTypeId,
          description: values.description,
          amount: values.amount,
          transactionDate: values.transactionDate,
        },
        { onSuccess }
      );
    }
  });

  return (
    <TransactionForm
      control={control}
      errors={errors}
      onSubmit={onSubmit}
      isSubmitting={isCreating || isUpdating || isCreatingRecurring || isUpdatingRecurring}
      canSubmit={canSubmit}
      categories={categories}
      transactionTypeOptions={transactionTypeOptions}
      hasCategorySelected={Boolean(categoryId)}
      mode={mode}
      repeatMonthly={repeatMonthly}
      dayRule={dayRule}
      onDayRuleChange={handleDayRuleChange}
      onDayValueTouched={() => {
        dayValueTouched.current = true;
      }}
      apiError={createError ?? updateError ?? createRecurringError ?? updateRecurringError}
      currency={(transaction ?? recurringTransaction)?.currency}
    />
  );
}
