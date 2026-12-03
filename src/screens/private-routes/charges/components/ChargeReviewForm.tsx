import * as Clipboard from 'expo-clipboard';
import { Check, Copy } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Controller, type Control, type FieldErrors } from 'react-hook-form';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { DateField } from '@/components/ui/date-field';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Text } from '@/components/ui/text';
import { getChargeAmount } from '@/lib/charge-amount';
import { formatBarcode, onlyDigits } from '@/lib/barcode';
import { duplicateChargeWarning, emailBodyWarning } from '@/lib/charge-upload-failure';
import { currencyPlaceholder, formatCurrency, parseCurrencyInput } from '@/lib/format';
import type { ConfirmChargeRequestSchema } from '@/schemas/services/charge/confirm-charge-request-schema';
import { useCharge } from '@/services/charge/get-charge-service';
import type { Category } from '@/types/entities/category';
import type { Charge } from '@/types/entities/charge';

import { duplicateWarning } from './ChargeList';

interface DuplicateChargeNoticeProps {
  chargeId: number;
  onOpen: (charge: Charge) => void;
}

// Only offers the button while the other charge is still waiting for review.
function DuplicateChargeNotice({ chargeId, onOpen }: DuplicateChargeNoticeProps) {
  const { t } = useTranslation();
  const { data: other } = useCharge(chargeId);

  return (
    <Card className="border-amber-500">
      <CardContent className="gap-2">
        <Text className="text-sm text-amber-600 dark:text-amber-400">{duplicateChargeWarning()}</Text>
        {other?.status === 'PendingReview' && (
          <Button
            variant="outline"
            size="sm"
            accessibilityRole="button"
            accessibilityLabel={t('chargeReview.openOtherA11y')}
            onPress={() => onOpen(other)}>
            <Text>{t('chargeReview.openOther')}</Text>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

const NEW_CATEGORY_VALUE = '__new__';

const COPIED_FEEDBACK_MS = 2000;

// The line is shown grouped as printed on the slip, and copied as digits only, which is what banking apps accept.
function BarcodeField({ barcode }: { barcode: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(onlyDigits(barcode) || barcode.trim());
    setCopied(true);
  };

  return (
    <View className="gap-1.5">
      <Text variant="muted" className="text-sm">
        {t('chargeReview.barcode')}
      </Text>
      <Text className="font-mono text-sm leading-6" selectable>
        {formatBarcode(barcode)}
      </Text>
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        accessibilityRole="button"
        accessibilityLabel={t('chargeReview.copyBarcodeA11y')}
        onPress={handleCopy}>
        <Icon as={copied ? Check : Copy} />
        <Text>{copied ? t('chargeReview.copiedBarcode') : t('mcpTokens.copy')}</Text>
      </Button>
    </View>
  );
}

interface ChargeReviewFormProps {
  charge: Charge;
  control: Control<ConfirmChargeRequestSchema>;
  errors: FieldErrors<ConfirmChargeRequestSchema>;
  categories: Category[];
  onConfirm: () => void;
  onDismiss: () => void;
  onOpenDuplicate: (charge: Charge) => void;
  onNewCategory: () => void;
  /** Suggested category that does not exist yet; offered as an extra "(nova) X" option. */
  newCategoryName: string | null;
  isNewCategorySelected: boolean;
  onSelectCategory: (selected: number | 'new' | undefined) => void;
  isConfirming: boolean;
  canSubmit: boolean;
  apiError?: Error | null;
}

export function ChargeReviewForm({
  charge,
  control,
  errors,
  categories,
  onConfirm,
  onDismiss,
  onOpenDuplicate,
  onNewCategory,
  newCategoryName,
  isNewCategorySelected,
  onSelectCategory,
  isConfirming,
  canSubmit,
  apiError,
}: ChargeReviewFormProps) {
  const { t } = useTranslation();
  const { currency } = getChargeAmount(charge);
  return (
    <ScrollView contentContainerClassName="gap-4 pb-8" keyboardShouldPersistTaps="handled">
      {charge.extractionSource === 'EmailBody' && (
        <Card className="border-amber-500">
          <CardContent>
            <Text className="text-sm text-amber-600 dark:text-amber-400">{emailBodyWarning()}</Text>
          </CardContent>
        </Card>
      )}

      {charge.possibleDuplicateChargeId != null && (
        <DuplicateChargeNotice chargeId={charge.possibleDuplicateChargeId} onOpen={onOpenDuplicate} />
      )}

      {charge.possibleDuplicateTransactionId != null && (
        <Card className="border-amber-500">
          <CardContent>
            <Text className="text-sm text-amber-600 dark:text-amber-400">{duplicateWarning()}</Text>
          </CardContent>
        </Card>
      )}

      {charge.issuer && (
        <Text variant="muted" className="text-sm">
          {t('chargeReview.issuer', { issuer: charge.issuer })}
        </Text>
      )}

      {charge.barcode && <BarcodeField barcode={charge.barcode} />}

      {apiError && <Text className="text-center text-sm text-error">{apiError.message}</Text>}

      <View className="gap-1.5">
        <Label nativeID="charge-description-label">{t('categories.description')}</Label>
        <Controller
          control={control}
          name="description"
          render={({ field: { value, onChange, onBlur } }) => (
            <Input
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder={t('charges.descriptionPlaceholder')}
              aria-labelledby="charge-description-label"
            />
          )}
        />
        {errors.description && <Text className="text-sm text-error">{errors.description.message}</Text>}
      </View>

      <View className="gap-1.5">
        <Label nativeID="charge-amount-label">{t('transactions.amount')}</Label>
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
              aria-labelledby="charge-amount-label"
              placeholder={currencyPlaceholder(currency)}
            />
          )}
        />
        {errors.amount && <Text className="text-sm text-error">{errors.amount.message}</Text>}
      </View>

      <View className="gap-1.5">
        <Label nativeID="charge-due-date-label">{t('charges.dueDate')}</Label>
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
            const newLabel = newCategoryName ? t('chargeReview.newCategoryOption', { name: newCategoryName }) : null;
            return (
              <Select
                value={
                  selected
                    ? { value: String(selected.categoryId), label: selected.description }
                    : isNewCategorySelected && newLabel
                      ? { value: NEW_CATEGORY_VALUE, label: newLabel }
                      : undefined
                }
                onValueChange={(option) =>
                  onSelectCategory(
                    !option ? undefined : option.value === NEW_CATEGORY_VALUE ? 'new' : Number(option.value)
                  )
                }>
                <SelectTrigger>
                  <SelectValue placeholder={t('common.select')} />
                </SelectTrigger>
                <SelectContent>
                  {newLabel && <SelectItem value={NEW_CATEGORY_VALUE} label={newLabel} />}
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
        {categories.length === 0 && !newCategoryName && (
          <Text variant="muted" className="text-sm">
            {t('chargeReview.noExpenseCategory')}
          </Text>
        )}
        <Button variant="outline" size="sm" className="self-start" onPress={onNewCategory} disabled={isConfirming}>
          <Text>{t('categories.new')}</Text>
        </Button>
      </View>

      <Text variant="muted" className="text-xs">
        {t('chargeReview.confirmCreatesExpense')}
      </Text>

      <Button onPress={onConfirm} disabled={isConfirming || !canSubmit}>
        <Text>{isConfirming ? t('chargeReview.confirming') : t('chargeReview.confirm')}</Text>
      </Button>
      <Button variant="outline" onPress={onDismiss} disabled={isConfirming}>
        <Text>{t('chargeReview.dismiss')}</Text>
      </Button>
    </ScrollView>
  );
}
