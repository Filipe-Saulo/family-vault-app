import { memo, useCallback } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ErrorState';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { formatCurrency } from '@/lib/format';
import { formatDateOnlyBR } from '@/lib/month-range';
import { PurposeCode } from '@/types/enums/purpose-code';
import type { Transaction } from '@/types/entities/transaction';

interface TransactionRowProps {
  transaction: Transaction;
  canModify: boolean;
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
}

const TransactionRow = memo(function TransactionRow({
  transaction,
  canModify,
  onEdit,
  onDelete,
}: TransactionRowProps) {
  const { t } = useTranslation();
  const isIncome = transaction.transactionType.code === PurposeCode.Income;

  return (
    <Card>
      <CardContent className="flex-row items-center justify-between gap-3">
        <View className="flex-1 gap-1">
          <View className="flex-row flex-wrap items-center gap-2">
            <Text className="font-medium">{transaction.description}</Text>
            {transaction.recurringTransactionId ? (
              <View className="bg-secondary rounded-full px-2 py-0.5">
                <Text className="text-secondary-foreground text-xs">{t('transactions.recurringBadge')}</Text>
              </View>
            ) : null}
          </View>
          <Text variant="muted" className="text-xs">
            {transaction.category.description} · {t(`kind.${transaction.transactionType.code}`, { defaultValue: transaction.transactionType.name })}
          </Text>
          <Text variant="muted" className="text-xs">
            {formatDateOnlyBR(transaction.transactionDate.slice(0, 10))}
          </Text>
        </View>
        <View className="items-end gap-2">
          <Text className={isIncome ? 'font-medium text-success' : 'font-medium text-error'}>
            {isIncome ? '+' : '-'} {formatCurrency(transaction.amount, transaction.currency)}
          </Text>
          {canModify && (
            <View className="flex-row gap-2">
              <Button
                variant="outline"
                size="sm"
                accessibilityRole="button"
                accessibilityLabel={t('transactions.editA11y', { name: transaction.description })}
                onPress={() => onEdit(transaction)}>
                <Text>{t('common.edit')}</Text>
              </Button>
              <Button
                variant="destructive"
                size="sm"
                accessibilityRole="button"
                accessibilityLabel={t('transactions.deleteA11y', { name: transaction.description })}
                onPress={() => onDelete(transaction)}>
                <Text>{t('common.delete')}</Text>
              </Button>
            </View>
          )}
        </View>
      </CardContent>
    </Card>
  );
});

interface TransactionListProps {
  transactions: Transaction[];
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  isRefreshing: boolean;
  onRefresh: () => void;
  onEndReached: () => void;
  isFetchingNextPage: boolean;
  nextPageErrorMessage: string | null;
  onRetryNextPage: () => void;
  canModify: (transaction: Transaction) => boolean;
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
}

const keyExtractor = (item: Transaction) => String(item.transactionId);

export function TransactionList({
  transactions,
  isLoading,
  errorMessage,
  onRetry,
  isRefreshing,
  onRefresh,
  onEndReached,
  isFetchingNextPage,
  nextPageErrorMessage,
  onRetryNextPage,
  canModify,
  onEdit,
  onDelete,
}: TransactionListProps) {
  const { t } = useTranslation();
  const renderItem = useCallback(
    ({ item }: { item: Transaction }) => (
      <TransactionRow transaction={item} canModify={canModify(item)} onEdit={onEdit} onDelete={onDelete} />
    ),
    [canModify, onEdit, onDelete]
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
      data={transactions}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      contentContainerClassName="gap-3"
      refreshing={isRefreshing}
      onRefresh={onRefresh}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      ListEmptyComponent={
        <Text variant="muted" className="mt-8 text-center">
          {t('transactions.empty')}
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
