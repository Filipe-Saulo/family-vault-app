import { Controller, type Control, type FieldErrors } from 'react-hook-form';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { DateField } from '@/components/ui/date-field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Text } from '@/components/ui/text';
import { currencyPlaceholder, formatCurrency, parseCurrencyInput } from '@/lib/format';
import type { ManualChargeRequestSchema } from '@/schemas/services/charge/manual-charge-request-schema';
import { useUserCurrency } from '@/services/user/use-user-currency';
import type { Category } from '@/types/entities/category';

interface ChargeManualFormProps {
  control: Control<ManualChargeRequestSchema>;
  errors: FieldErrors<ManualChargeRequestSchema>;
  categories: Category[];
  onSubmit: () => void;
  isSubmitting: boolean;
  canSubmit: boolean;
  apiError?: Error | null;
}

// Same fields as ChargeReviewForm, without the charge-specific parts (duplicate warning, dismiss).
export function ChargeManualForm({
  control,
  errors,
  categories,
  onSubmit,
  isSubmitting,
  canSubmit,
  apiError,
}: ChargeManualFormProps) {
  const { t } = useTranslation();
  const currency = useUserCurrency();
  return (
    <ScrollView contentContainerClassName="gap-4 pb-8" keyboardShouldPersistTaps="handled">
      <Text variant="muted" className="text-sm">
        {t('chargeManual.intro')}
      </Text>

      {apiError && <Text className="text-center text-sm text-error">{apiError.message}</Text>}

      <View className="gap-1.5">
        <Label nativeID="manual-issuer-label">{t('chargeManual.issuer')}</Label>
        <Controller
          control={control}
          name="issuer"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder={t('chargeManual.issuerPlaceholder')}
              aria-labelledby="manual-issuer-label"
            />
          )}
        />
      </View>

      <View className="gap-1.5">
        <Label nativeID="manual-description-label">{t('categories.description')}</Label>
        <Controller
          control={control}
          name="description"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder={t('charges.descriptionPlaceholder')}
              aria-labelledby="manual-description-label"
            />
          )}
        />
        {errors.description && <Text className="text-sm text-error">{errors.description.message}</Text>}
      </View>

      <View className="gap-1.5">
        <Label nativeID="manual-amount-label">{t('transactions.amount')}</Label>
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
              aria-labelledby="manual-amount-label"
              placeholder={currencyPlaceholder(currency)}
            />
          )}
        />
        {errors.amount && <Text className="text-sm text-error">{errors.amount.message}</Text>}
      </View>

      <View className="gap-1.5">
        <Label nativeID="manual-due-date-label">{t('charges.dueDate')}</Label>
        <Controller
          control={control}
          name="dueDate"
          render={({ field: { value, onChange, onBlur } }) => (
            <DateField value={value} onChange={onChange} onBlur={onBlur} />
          )}
        />
        {errors.dueDate && <Text className="text-sm text-error">{errors.dueDate.message}</Text>}
      </View>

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

      <Text variant="muted" className="text-xs">
        {t('chargeManual.createsExpense')}
      </Text>

      <Button onPress={onSubmit} disabled={isSubmitting || !canSubmit}>
        <Text>{isSubmitting ? t('mcpTokens.creating') : t('chargeManual.submit')}</Text>
      </Button>
    </ScrollView>
  );
}
