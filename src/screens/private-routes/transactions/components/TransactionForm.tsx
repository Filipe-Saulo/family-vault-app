import { Controller, type Control, type FieldErrors } from 'react-hook-form';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { DateField } from '@/components/ui/date-field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Text } from '@/components/ui/text';
import { currencyPlaceholder, formatCurrency, parseCurrencyInput } from '@/lib/format';
import type { CreateTransactionRequestSchema } from '@/schemas/services/transaction/create-transaction-request-schema';
import { useUserCurrency } from '@/services/user/use-user-currency';
import type { Category } from '@/types/entities/category';
import type { TransactionType } from '@/types/entities/transaction-type';

interface TransactionFormProps {
  control: Control<CreateTransactionRequestSchema>;
  errors: FieldErrors<CreateTransactionRequestSchema>;
  onSubmit: () => void;
  isSubmitting: boolean;
  canSubmit: boolean;
  categories: Category[];
  transactionTypeOptions: TransactionType[];
  hasCategorySelected: boolean;
  mode: 'create' | 'edit';
  apiError?: Error | null;
  // Editing keeps the transaction's own currency; creating uses the logged user's.
  currency?: string;
}

export function TransactionForm({
  control,
  errors,
  onSubmit,
  isSubmitting,
  canSubmit,
  categories,
  transactionTypeOptions,
  hasCategorySelected,
  mode,
  apiError,
  currency: transactionCurrency,
}: TransactionFormProps) {
  const { t } = useTranslation();
  const userCurrency = useUserCurrency();
  const currency = transactionCurrency ?? userCurrency;
  return (
    <View className="gap-4">
      {apiError && <Text className="text-center text-sm text-error">{apiError.message}</Text>}

      <View className="gap-1.5">
        <Label>{t('transactions.category')}</Label>
        <Controller
          control={control}
          name="categoryId"
          render={({ field: { value, onChange } }) => {
            const selected = categories.find((c) => c.categoryId === value);
            return (
              <Select
                value={selected ? { value: String(selected.categoryId), label: selected.description } : undefined}
                onValueChange={(option) => onChange(option ? Number(option.value) : undefined)}>
                <SelectTrigger>
                  <SelectValue placeholder={t('common.select')} />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem
                      key={category.categoryId}
                      value={String(category.categoryId)}
                      label={category.description}
                    />
                  ))}
                </SelectContent>
              </Select>
            );
          }}
        />
        {errors.categoryId && <Text className="text-sm text-error">{errors.categoryId.message}</Text>}
      </View>

      <View className="gap-1.5">
        <Label>{t('transactions.type')}</Label>
        <Controller
          control={control}
          name="transactionTypeId"
          render={({ field: { value, onChange } }) => {
            const selected = transactionTypeOptions.find((t) => t.transactionTypeId === value);
            return (
              <Select
                value={selected ? { value: String(selected.transactionTypeId), label: selected.name } : undefined}
                onValueChange={(option) => onChange(option ? Number(option.value) : undefined)}>
                <SelectTrigger>
                  <SelectValue
                    placeholder={hasCategorySelected ? t('transactions.selectType') : t('transactions.selectCategoryFirst')}
                  />
                </SelectTrigger>
                <SelectContent>
                  {transactionTypeOptions.map((type) => (
                    <SelectItem
                      key={type.transactionTypeId}
                      value={String(type.transactionTypeId)}
                      label={t(`kind.${type.code}`, { defaultValue: type.name })}
                    />
                  ))}
                </SelectContent>
              </Select>
            );
          }}
        />
        {errors.transactionTypeId && (
          <Text className="text-sm text-error">{errors.transactionTypeId.message}</Text>
        )}
      </View>

      <View className="gap-1.5">
        <Label nativeID="transaction-amount-label">{t('transactions.amount')}</Label>
        <Controller
          control={control}
          name="amount"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input
              value={value ? formatCurrency(value, currency) : ''}
              onChangeText={(text) => {
                const amount = parseCurrencyInput(text, currency);
                onChange(amount > 0 ? amount : undefined);
              }}
              onBlur={onBlur}
              keyboardType="number-pad"
              aria-labelledby="transaction-amount-label"
              placeholder={currencyPlaceholder(currency)}
            />
          )}
        />
        {errors.amount && <Text className="text-sm text-error">{errors.amount.message}</Text>}
      </View>

      <View className="gap-1.5">
        <Label nativeID="transaction-date-label">{t('transactions.date')}</Label>
        <Controller
          control={control}
          name="transactionDate"
          render={({ field: { value, onChange, onBlur } }) => (
            <DateField value={value} onChange={onChange} onBlur={onBlur} />
          )}
        />
        {errors.transactionDate && (
          <Text className="text-sm text-error">{errors.transactionDate.message}</Text>
        )}
      </View>

      <View className="gap-1.5">
        <Label nativeID="transaction-description-label">{t('transactions.details')}</Label>
        <Controller
          control={control}
          name="description"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder={t('transactions.detailsPlaceholder')}
              aria-labelledby="transaction-description-label"
            />
          )}
        />
        {errors.description && <Text className="text-sm text-error">{errors.description.message}</Text>}
      </View>

      <Button onPress={onSubmit} disabled={isSubmitting || !canSubmit}>
        <Text>
          {isSubmitting ? t('common.saving') : mode === 'create' ? t('transactions.create') : t('common.saveChanges')}
        </Text>
      </Button>
    </View>
  );
}
