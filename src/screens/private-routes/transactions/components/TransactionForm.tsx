import { Controller, useWatch, type Control, type FieldErrors } from 'react-hook-form';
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
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import { minRecurringStartDate } from '@/services/assistant/voice-item';
import { currencyPlaceholder, formatCurrency, parseCurrencyInput } from '@/lib/format';
import type { TransactionFormSchema } from '@/schemas/services/transaction/transaction-form-schema';
import { useUserCurrency } from '@/services/user/use-user-currency';
import type { Category } from '@/types/entities/category';
import type { TransactionType } from '@/types/entities/transaction-type';

interface TransactionFormProps {
  control: Control<TransactionFormSchema>;
  errors: FieldErrors<TransactionFormSchema>;
  onSubmit: () => void;
  isSubmitting: boolean;
  canSubmit: boolean;
  categories: Category[];
  transactionTypeOptions: TransactionType[];
  hasCategorySelected: boolean;
  // edit-recurring edits a recurrence: the rule block is always on and the date is its start.
  mode: 'create' | 'edit' | 'edit-recurring';
  repeatMonthly: boolean;
  dayRule: 'FixedDay' | 'BusinessDay';
  onDayRuleChange: (dayRule: 'FixedDay' | 'BusinessDay') => void;
  onDayValueTouched: () => void;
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
  repeatMonthly,
  dayRule,
  onDayRuleChange,
  onDayValueTouched,
  apiError,
  currency: transactionCurrency,
}: TransactionFormProps) {
  const { t } = useTranslation();
  const userCurrency = useUserCurrency();
  const currency = transactionCurrency ?? userCurrency;
  const showRule = mode === 'edit-recurring' || (mode === 'create' && repeatMonthly);
  const startDate = useWatch({ control, name: 'transactionDate' });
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
                value={
                  selected
                    ? {
                        value: String(selected.transactionTypeId),
                        label: t(`kind.${selected.code}`, { defaultValue: selected.name }),
                      }
                    : undefined
                }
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
        <Label nativeID="transaction-date-label">
          {showRule ? t('recurring.startDate') : t('transactions.date')}
        </Label>
        <Controller
          control={control}
          name="transactionDate"
          render={({ field: { value, onChange, onBlur } }) => (
            <DateField
              value={value}
              onChange={onChange}
              onBlur={onBlur}
              // Editing an older recurring keeps its current start selectable (the API only checks a changed start).
              minimumDate={
                showRule
                  ? mode === 'edit-recurring' && value && value < minRecurringStartDate()
                    ? value
                    : minRecurringStartDate()
                  : undefined
              }
            />
          )}
        />
        {errors.transactionDate && (
          <Text className="text-sm text-error">{errors.transactionDate.message}</Text>
        )}
      </View>

      {mode === 'create' && (
        <View className="gap-1">
          <View className="flex-row items-center justify-between">
            <Label nativeID="transaction-repeat-label">{t('transactions.repeatMonthly')}</Label>
            <Controller
              control={control}
              name="repeatMonthly"
              render={({ field: { value, onChange } }) => (
                <Switch checked={value} onCheckedChange={onChange} aria-labelledby="transaction-repeat-label" />
              )}
            />
          </View>
          <Text variant="muted" className="text-xs">
            {t('transactions.repeatMonthlyHint')}
          </Text>
        </View>
      )}

      {showRule && (
        <View className="gap-4">
          <View className="gap-1.5">
            <Label>{t('recurring.rule')}</Label>
            <View className="flex-row gap-2">
              <Button
                className="flex-1"
                variant={dayRule === 'FixedDay' ? 'default' : 'outline'}
                onPress={() => onDayRuleChange('FixedDay')}>
                <Text>{t('recurring.fixedDay')}</Text>
              </Button>
              <Button
                className="flex-1"
                variant={dayRule === 'BusinessDay' ? 'default' : 'outline'}
                onPress={() => onDayRuleChange('BusinessDay')}>
                <Text>{t('recurring.businessDay')}</Text>
              </Button>
            </View>
          </View>

          <View className="gap-1.5">
            <Label nativeID="transaction-day-value-label">
              {dayRule === 'FixedDay' ? t('recurring.dayOfMonth') : t('recurring.businessDayNumber')}
            </Label>
            <Controller
              control={control}
              name="dayValue"
              render={({ field: { value, onChange, onBlur } }) => (
                <Input
                  value={value === undefined ? '' : String(value)}
                  onChangeText={(text) => {
                    const digits = text.replace(/\D/g, '');
                    onDayValueTouched();
                    onChange(digits ? Number(digits) : undefined);
                  }}
                  onBlur={onBlur}
                  keyboardType="number-pad"
                  maxLength={2}
                  aria-labelledby="transaction-day-value-label"
                />
              )}
            />
            {dayRule === 'FixedDay' && (
              <Text variant="muted" className="text-xs">
                {t('recurring.shortMonthHint')}
              </Text>
            )}
            {errors.dayValue && <Text className="text-sm text-error">{errors.dayValue.message}</Text>}
          </View>

          <View className="gap-1.5">
            <Label>{t('recurring.endDate')}</Label>
            <Controller
              control={control}
              name="endDate"
              render={({ field: { value, onChange, onBlur } }) => (
                <View className="gap-2">
                  <DateField
                    value={value}
                    onChange={onChange}
                    onBlur={onBlur}
                    placeholder={t('recurring.noEnd')}
                    minimumDate={startDate || undefined}
                  />
                  {value ? (
                    <Button variant="outline" size="sm" onPress={() => onChange(undefined)}>
                      <Text>{t('recurring.noEnd')}</Text>
                    </Button>
                  ) : null}
                </View>
              )}
            />
            {errors.endDate && <Text className="text-sm text-error">{errors.endDate.message}</Text>}
          </View>
        </View>
      )}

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
