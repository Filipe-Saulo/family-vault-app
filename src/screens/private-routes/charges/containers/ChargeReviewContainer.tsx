import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { t as translate } from '@/i18n';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { ChargesStackRoutes } from '@/navigation/private-routes/charges-stack/chargesRoutes';
import {
  confirmChargeRequestSchema,
  type ConfirmChargeRequestSchema,
} from '@/schemas/services/charge/confirm-charge-request-schema';
import { useCategoriesLookup } from '@/services/category/lookup-categories-service';
import { getChargeAmount } from '@/lib/charge-amount';
import { useConfirmCharge } from '@/services/charge/confirm-charge-service';
import { useDismissCharge } from '@/services/charge/dismiss-charge-service';
import type { Charge } from '@/types/entities/charge';
import { PurposeCode } from '@/types/enums/purpose-code';

import { isNewCategorySuggestion } from '../components/ChargeList';
import { ChargeReviewForm } from '../components/ChargeReviewForm';
import { NewCategoryDialog } from '../components/NewCategoryDialog';

export const confirmedNotice = () => translate('chargeReview.confirmedNotice');
export const dismissedNotice = () => translate('chargeReview.dismissedNotice');

interface ChargeReviewContainerProps {
  charge: Charge;
}

export function ChargeReviewContainer({ charge }: ChargeReviewContainerProps) {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<ChargesStackRoutes>>();
  const queryClient = useQueryClient();
  const [isDismissOpen, setIsDismissOpen] = useState(false);
  const [ignoreSender, setIgnoreSender] = useState(false);
  const [isNewCategoryOpen, setIsNewCategoryOpen] = useState(false);
  const isFromGmail = charge.source === 'Gmail';

  const { data: categoriesLookup } = useCategoriesLookup();
  // Confirming creates an expense, so only expense categories are valid.
  const categories = useMemo(
    () => (categoriesLookup ?? []).filter((category) => category.purpose.code === PurposeCode.Expense),
    [categoriesLookup]
  );

  const { mutate: confirmCharge, isPending: isConfirming, error: confirmError } = useConfirmCharge();
  const {
    mutate: dismissCharge,
    isPending: isDismissing,
    error: dismissError,
    reset: resetDismiss,
  } = useDismissCharge();

  const {
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<ConfirmChargeRequestSchema>({
    resolver: zodResolver(confirmChargeRequestSchema),
    defaultValues: {
      description: charge.description ?? charge.issuer ?? '',
      // Converted amount (user's currency) when the API sent one, else the bill's own amount and currency.
      amount: getChargeAmount(charge).amount ?? undefined,
      dueDate: charge.dueDate?.slice(0, 10) ?? '',
      // A new-category suggestion starts selected as "(nova) X".
      newCategoryName: isNewCategorySuggestion(charge) ? (charge.suggestedNewCategoryName ?? '').trim() : undefined,
    },
  });

  // Declared before the pre-select effect below: on React Native, useWatch subscribes in a plain effect (its layout
  // effect falls back to useEffect off the web), and effects run in order.
  // With the categories already cached, a setValue that runs first is missed, and Confirm stays disabled while the
  // field shows the suggested category.
  const [description, amount, dueDate, categoryId, newCategoryName] = useWatch({
    control,
    name: ['description', 'amount', 'dueDate', 'categoryId', 'newCategoryName'],
  });

  // Pre-select the suggested category only once it shows up among the expense categories, so the form never
  // submits a category the user cannot see.
  useEffect(() => {
    const suggested = charge.suggestedCategoryId;
    if (
      suggested != null &&
      getValues('categoryId') === undefined &&
      categories.some((category) => category.categoryId === suggested)
    ) {
      setValue('categoryId', suggested);
    }
  }, [categories, charge.suggestedCategoryId, getValues, setValue]);
  const hasVisibleCategory =
    categoryId != null ? categories.some((category) => category.categoryId === categoryId) : Boolean(newCategoryName);

  // Picking one kind of category clears the other: the API takes exactly one.
  const onSelectCategory = (selected: number | 'new' | undefined) => {
    if (selected === 'new') {
      setValue('categoryId', undefined, { shouldValidate: true });
      setValue('newCategoryName', (charge.suggestedNewCategoryName ?? '').trim(), { shouldValidate: true });
    } else {
      setValue('newCategoryName', undefined);
      setValue('categoryId', selected, { shouldValidate: true });
    }
  };
  const canSubmit = Boolean(description?.trim()) && Boolean(amount) && Boolean(dueDate) && hasVisibleCategory;

  // A 409 means the bill was already handled elsewhere: refresh the list so it stops showing it.
  const refreshCharges = () => queryClient.invalidateQueries({ queryKey: ['charges'] });

  const onConfirm = handleSubmit((values) => {
    confirmCharge(
      { chargeId: charge.chargeId, payload: { ...values, currency: getChargeAmount(charge).currency } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['charges'] });
          queryClient.invalidateQueries({ queryKey: ['categories'] });
          queryClient.invalidateQueries({ queryKey: ['transactions'] });
          queryClient.invalidateQueries({ queryKey: ['dashboardSummary'] });
          navigation.popTo('charges', { notice: confirmedNotice() });
        },
        onError: refreshCharges,
      }
    );
  });

  const onDismiss = () => {
    dismissCharge(
      { chargeId: charge.chargeId, ignoreSender: isFromGmail && ignoreSender },
      {
        onSuccess: () => {
          setIsDismissOpen(false);
          queryClient.invalidateQueries({ queryKey: ['charges'] });
          if (isFromGmail && ignoreSender) queryClient.invalidateQueries({ queryKey: ['gmail', 'ignored-senders'] });
          navigation.popTo('charges', { notice: dismissedNotice() });
        },
        onError: refreshCharges,
      }
    );
  };

  return (
    <>
      <ChargeReviewForm
        charge={charge}
        control={control}
        errors={errors}
        categories={categories}
        onConfirm={onConfirm}
        onDismiss={() => setIsDismissOpen(true)}
        onOpenDuplicate={(other) => navigation.replace('chargeReview', { charge: other })}
        onNewCategory={() => setIsNewCategoryOpen(true)}
        newCategoryName={isNewCategorySuggestion(charge) ? (charge.suggestedNewCategoryName ?? '').trim() : null}
        isNewCategorySelected={newCategoryName != null && categoryId == null}
        onSelectCategory={onSelectCategory}
        isConfirming={isConfirming}
        canSubmit={canSubmit && !isDismissing}
        apiError={confirmError}
      />
      <NewCategoryDialog
        open={isNewCategoryOpen}
        onOpenChange={setIsNewCategoryOpen}
        onCreated={(category) => onSelectCategory(category.categoryId)}
      />
      <ConfirmDialog
        open={isDismissOpen}
        onOpenChange={setIsDismissOpen}
        title={t('chargeReview.dismissTitle')}
        description={t('chargeReview.dismissDescription')}
        confirmLabel={t('chargeReview.dismiss')}
        isConfirming={isDismissing}
        errorMessage={dismissError?.message}
        confirmingLabel={t('chargeReview.dismissing')}
        cancelLabel={t('common.cancel')}
        onOpen={() => {
          resetDismiss();
          setIgnoreSender(false);
        }}
        onConfirm={onDismiss}>
        {isFromGmail && (
          <View className="flex-row items-center justify-between gap-3">
            <Label nativeID="ignore-sender" className="flex-1">
              {t('chargeReview.ignoreSender')}
            </Label>
            <Switch
              checked={ignoreSender}
              onCheckedChange={setIgnoreSender}
              disabled={isDismissing}
              aria-labelledby="ignore-sender"
            />
          </View>
        )}
      </ConfirmDialog>
    </>
  );
}
