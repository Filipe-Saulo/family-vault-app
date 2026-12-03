import { memo, useCallback, type ReactElement } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { t as translate } from '@/i18n';

import { ErrorState } from '@/components/ErrorState';
import { TourTarget } from '@/components/tour/TourTarget';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { duplicateChargeWarning, emailBodyLabel } from '@/lib/charge-upload-failure';
import { getChargeAmount } from '@/lib/charge-amount';
import { formatCurrency } from '@/lib/format';
import { formatDateOnlyBR } from '@/lib/month-range';
import type { Charge } from '@/types/entities/charge';

export const duplicateWarning = () => translate('charges.duplicateTransactionWarning');

/** True when the suggestion is a category that does not exist yet (the API creates it on confirm). */
export const isNewCategorySuggestion = (charge: Charge) =>
  charge.suggestedCategoryId == null && !!charge.suggestedNewCategoryName?.trim();

/**
 * What "Aprovar" sends: the bill as read, with the suggested category (existing id or new name). Null when
 * something needs a person. A recorded duplicate warning does not block: the duplicate check runs on the tap.
 */
export function getQuickApproval(charge: Charge, expenseCategoryNames: Map<number, string>) {
  const description = (charge.description ?? charge.issuer ?? '').trim();
  if (!description || !charge.dueDate) return null;
  const { amount, currency } = getChargeAmount(charge);
  if (amount == null || amount <= 0) return null;
  const base = { description, amount, currency, dueDate: charge.dueDate.slice(0, 10) };
  const categoryId = charge.suggestedCategoryId;
  if (categoryId != null) return expenseCategoryNames.has(categoryId) ? { ...base, categoryId } : null;
  const newCategoryName = charge.suggestedNewCategoryName?.trim();
  return newCategoryName ? { ...base, newCategoryName } : null;
}

interface ChargeRowProps {
  charge: Charge;
  onReview: (charge: Charge) => void;
  suggestedCategoryName: string | null;
  isNewCategory: boolean;
  canApprove: boolean;
  onApprove: (charge: Charge) => void;
  isApproving: boolean;
  approveErrorMessage: string | null;
  /** The first card's actions are the tour's "Aprovar" step. */
  isTourTarget: boolean;
}

const ChargeRow = memo(function ChargeRow({
  charge,
  onReview,
  suggestedCategoryName,
  isNewCategory,
  canApprove,
  onApprove,
  isApproving,
  approveErrorMessage,
  isTourTarget,
}: ChargeRowProps) {
  const { t } = useTranslation();
  const title = charge.description ?? charge.issuer ?? t('charges.noDescription');

  return (
    <Card>
      <CardContent className="gap-2">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1 gap-1">
            <Text className="font-medium">{title}</Text>
            {charge.issuer && charge.description && (
              <Text variant="muted" className="text-xs">
                {charge.issuer}
              </Text>
            )}
            <Text variant="muted" className="text-xs">
              {charge.dueDate ? t('charges.dueOn', { date: formatDateOnlyBR(charge.dueDate.slice(0, 10)) }) : t('charges.dueToFill')}
            </Text>
          </View>
          <Text className="font-medium text-error">
            {charge.amount == null
              ? t('charges.amountToFill')
              : charge.convertedAmount != null
                ? `${formatCurrency(charge.amount, charge.currency)} ≈ ${formatCurrency(charge.convertedAmount, charge.userCurrency)}`
                : formatCurrency(charge.amount, charge.currency)}
          </Text>
        </View>
        {charge.possibleDuplicateTransactionId != null && (
          <Text className="text-xs text-amber-600 dark:text-amber-400">{duplicateWarning()}</Text>
        )}
        {charge.possibleDuplicateChargeId != null && (
          <Text className="text-xs text-amber-600 dark:text-amber-400">{duplicateChargeWarning()}</Text>
        )}
        {charge.extractionSource === 'EmailBody' && (
          <Text variant="muted" className="text-xs">
            {emailBodyLabel()}
          </Text>
        )}
        {suggestedCategoryName && (
          <View className="flex-row flex-wrap items-center gap-2">
            <Text variant="muted" className="text-xs">
              {t('charges.suggestedCategory', { name: suggestedCategoryName })}
            </Text>
            {isNewCategory && (
              <View className="rounded bg-primary px-1.5 py-0.5">
                <Text className="text-xs text-primary-foreground">{t('charges.newCategoryBadge')}</Text>
              </View>
            )}
          </View>
        )}
        {approveErrorMessage && <Text className="text-xs text-error">{approveErrorMessage}</Text>}
        <TourTarget id="billsApprove" enabled={isTourTarget} className="flex-row gap-2">
          {canApprove && (
            <Button
              className="flex-1"
              size="sm"
              accessibilityRole="button"
              accessibilityLabel={t('charges.approveA11y', { title })}
              disabled={isApproving}
              onPress={() => onApprove(charge)}>
              <Text>{isApproving ? t('charges.approving') : t('charges.approve')}</Text>
            </Button>
          )}
          <Button
            className="flex-1"
            variant="outline"
            size="sm"
            accessibilityRole="button"
            accessibilityLabel={t('charges.reviewA11y', { title })}
            disabled={isApproving}
            onPress={() => onReview(charge)}>
            <Text>{t('charges.review')}</Text>
          </Button>
        </TourTarget>
      </CardContent>
    </Card>
  );
});

interface ChargeListProps {
  /** Scrolls together with the list (the panels above it), so the list never shrinks to a strip. */
  header?: ReactElement;
  charges: Charge[];
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  isRefreshing: boolean;
  onRefresh: () => void;
  onEndReached: () => void;
  isFetchingNextPage: boolean;
  nextPageErrorMessage: string | null;
  onRetryNextPage: () => void;
  onReview: (charge: Charge) => void;
  /** Expense categories by id: names the suggestion and decides whether "Aprovar" shows. */
  expenseCategoryNames: Map<number, string>;
  onApprove: (charge: Charge) => void;
  /** Cards being approved: each one on its own. */
  approvingChargeIds: ReadonlySet<number>;
  approveErrors: ReadonlyMap<number, string>;
}

const keyExtractor = (item: Charge) => String(item.chargeId);

export function ChargeList({
  header,
  charges,
  isLoading,
  errorMessage,
  onRetry,
  isRefreshing,
  onRefresh,
  onEndReached,
  isFetchingNextPage,
  nextPageErrorMessage,
  onRetryNextPage,
  onReview,
  expenseCategoryNames,
  onApprove,
  approvingChargeIds,
  approveErrors,
}: ChargeListProps) {
  const { t } = useTranslation();
  const renderItem = useCallback(
    ({ item, index }: { item: Charge; index: number }) => (
      <ChargeRow
        charge={item}
        onReview={onReview}
        suggestedCategoryName={
          item.suggestedCategoryId != null
            ? (expenseCategoryNames.get(item.suggestedCategoryId) ?? null)
            : isNewCategorySuggestion(item)
              ? (item.suggestedNewCategoryName ?? '').trim()
              : null
        }
        isNewCategory={isNewCategorySuggestion(item)}
        canApprove={getQuickApproval(item, expenseCategoryNames) !== null}
        onApprove={onApprove}
        isApproving={approvingChargeIds.has(item.chargeId)}
        approveErrorMessage={approveErrors.get(item.chargeId) ?? null}
        isTourTarget={index === 0}
      />
    ),
    [onReview, expenseCategoryNames, onApprove, approvingChargeIds, approveErrors]
  );

  // Loading and a failed first load show in place of the items, below the header.
  const isBlocked = isLoading || !!errorMessage;
  const emptyContent = isLoading ? (
    <View className="items-center justify-center py-8">
      <ActivityIndicator />
    </View>
  ) : errorMessage ? (
    <ErrorState message={errorMessage} onRetry={onRetry} />
  ) : (
    <Text variant="muted" className="mt-8 text-center">
      {t('charges.empty')}
    </Text>
  );

  return (
    <FlatList
      data={isBlocked ? [] : charges}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      contentContainerClassName="gap-3 pb-4"
      refreshing={isRefreshing}
      onRefresh={onRefresh}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      ListHeaderComponent={header}
      ListEmptyComponent={emptyContent}
      ListFooterComponent={
        nextPageErrorMessage ? (
          <ErrorState message={nextPageErrorMessage} onRetry={onRetryNextPage} />
        ) : isFetchingNextPage ? (
          <View className="items-center py-4">
            <ActivityIndicator />
          </View>
        ) : null
      }
    />
  );
}
