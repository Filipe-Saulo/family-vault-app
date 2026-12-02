import { memo, useCallback } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ErrorState';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { formatCurrency, formatDayRule } from '@/lib/format';
import { formatDateOnlyBR } from '@/lib/month-range';
import { PurposeCode } from '@/types/enums/purpose-code';
import type { RecurringTransaction } from '@/types/entities/recurring-transaction';

interface RecurringRowProps {
  item: RecurringTransaction;
  canModify: boolean;
  isTogglingPause: boolean;
  onEdit: (item: RecurringTransaction) => void;
  onDelete: (item: RecurringTransaction) => void;
  onTogglePause: (item: RecurringTransaction) => void;
}

const RecurringRow = memo(function RecurringRow({
  item,
  canModify,
  isTogglingPause,
  onEdit,
  onDelete,
  onTogglePause,
}: RecurringRowProps) {
  const { t } = useTranslation();
  const isIncome = item.transactionType.code === PurposeCode.Income;
  const showPausedReason = item.status === 'Paused' && item.pausedReason === 'CategoryUnavailable';

  return (
    <Card>
      <CardContent className="gap-3">
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1 gap-1">
            <Text className="font-medium">{item.description}</Text>
            <Text variant="muted" className="text-xs">
              {item.category.description} · {formatDayRule(item.dayRule, item.dayValue)}
            </Text>
            <Text variant="muted" className="text-xs">
              {item.nextOccurrenceDate
                ? t('recurring.next', { date: formatDateOnlyBR(item.nextOccurrenceDate.slice(0, 10)) })
                : t('recurring.noNext')}
              {item.endDate ? ` · ${t('recurring.until', { date: formatDateOnlyBR(item.endDate.slice(0, 10)) })}` : ''}
            </Text>
            <Text className={item.status === 'Active' ? 'text-xs text-success' : 'text-xs text-muted-foreground'}>
              {t(`recurring.status.${item.status}`)}
            </Text>
          </View>
          <Text className={isIncome ? 'font-medium text-success' : 'font-medium text-error'}>
            {isIncome ? '+' : '-'} {formatCurrency(item.amount, item.currency)}
          </Text>
        </View>
        {showPausedReason && (
          <Text className="text-xs text-error">{t('recurring.pausedReason.CategoryUnavailable')}</Text>
        )}
        {canModify && (
          <View className="flex-row flex-wrap justify-end gap-2">
            {item.status !== 'Ended' && (
              <Button
                variant="outline"
                size="sm"
                disabled={isTogglingPause}
                accessibilityRole="button"
                accessibilityLabel={t(item.status === 'Paused' ? 'recurring.resumeA11y' : 'recurring.pauseA11y', {
                  name: item.description,
                })}
                onPress={() => onTogglePause(item)}>
                <Text>{item.status === 'Paused' ? t('recurring.resume') : t('recurring.pause')}</Text>
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              accessibilityRole="button"
              accessibilityLabel={t('recurring.editA11y', { name: item.description })}
              onPress={() => onEdit(item)}>
              <Text>{t('common.edit')}</Text>
            </Button>
            <Button
              variant="destructive"
              size="sm"
              accessibilityRole="button"
              accessibilityLabel={t('recurring.deleteA11y', { name: item.description })}
              onPress={() => onDelete(item)}>
              <Text>{t('common.delete')}</Text>
            </Button>
          </View>
        )}
      </CardContent>
    </Card>
  );
});

interface RecurringTransactionListProps {
  items: RecurringTransaction[];
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  isRefreshing: boolean;
  onRefresh: () => void;
  onEndReached: () => void;
  isFetchingNextPage: boolean;
  nextPageErrorMessage: string | null;
  onRetryNextPage: () => void;
  actionErrorMessage: string | null;
  togglingPauseId: number | null;
  canModify: (item: RecurringTransaction) => boolean;
  onEdit: (item: RecurringTransaction) => void;
  onDelete: (item: RecurringTransaction) => void;
  onTogglePause: (item: RecurringTransaction) => void;
}

const keyExtractor = (item: RecurringTransaction) => String(item.recurringTransactionId);

export function RecurringTransactionList({
  items,
  isLoading,
  errorMessage,
  onRetry,
  isRefreshing,
  onRefresh,
  onEndReached,
  isFetchingNextPage,
  nextPageErrorMessage,
  onRetryNextPage,
  actionErrorMessage,
  togglingPauseId,
  canModify,
  onEdit,
  onDelete,
  onTogglePause,
}: RecurringTransactionListProps) {
  const { t } = useTranslation();
  const renderItem = useCallback(
    ({ item }: { item: RecurringTransaction }) => (
      <RecurringRow
        item={item}
        canModify={canModify(item)}
        isTogglingPause={togglingPauseId === item.recurringTransactionId}
        onEdit={onEdit}
        onDelete={onDelete}
        onTogglePause={onTogglePause}
      />
    ),
    [canModify, togglingPauseId, onEdit, onDelete, onTogglePause]
  );

  if (isLoading) {
    return (
      <View className="items-center justify-center py-8">
        <ActivityIndicator />
      </View>
    );
  }

  if (errorMessage) {
    return <ErrorState message={errorMessage} onRetry={onRetry} />;
  }

  return (
    <FlatList
      data={items}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      contentContainerClassName="gap-3"
      refreshing={isRefreshing}
      onRefresh={onRefresh}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      ListHeaderComponent={
        actionErrorMessage ? <Text className="text-center text-sm text-error">{actionErrorMessage}</Text> : null
      }
      ListEmptyComponent={
        <Text variant="muted" className="mt-8 text-center">
          {t('recurring.empty')}
        </Text>
      }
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
