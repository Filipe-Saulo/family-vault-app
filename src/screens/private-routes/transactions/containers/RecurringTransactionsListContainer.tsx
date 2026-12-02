import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { hasPermission, hasRole } from '@/lib/permissions';
import type { TransactionsStackRoutes } from '@/navigation/private-routes/transactions-stack/transactionsRoutes';
import { useDeleteRecurringTransaction } from '@/services/recurring-transaction/delete-recurring-transaction-service';
import { useRecurringTransactions } from '@/services/recurring-transaction/list-recurring-transactions-service';
import { useSetRecurringTransactionPaused } from '@/services/recurring-transaction/set-recurring-transaction-paused-service';
import { useAuthStore } from '@/store/authStore';
import type { RecurringTransaction } from '@/types/entities/recurring-transaction';

import { RecurringTransactionList } from '../components/RecurringTransactionList';

const PAGE_SIZE = 20;

export function RecurringTransactionsListContainer() {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<TransactionsStackRoutes>>();
  const queryClient = useQueryClient();
  const [itemToDelete, setItemToDelete] = useState<RecurringTransaction | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const roles = useAuthStore((state) => state.roles);
  const permissions = useAuthStore((state) => state.permissions);
  const userId = useAuthStore((state) => state.userId);

  const { data, isLoading, isError, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useRecurringTransactions({ pageSize: PAGE_SIZE });
  const {
    mutate: deleteRecurring,
    isPending: isDeleting,
    error: deleteError,
    reset: resetDelete,
  } = useDeleteRecurringTransaction();
  const {
    mutate: setPaused,
    isPending: isTogglingPause,
    error: pauseError,
    variables: pauseVariables,
  } = useSetRecurringTransactionPaused();

  const items = useMemo(() => data?.pages.flatMap((page) => page.items) ?? [], [data]);

  const canModify = useCallback(
    (item: RecurringTransaction) =>
      hasRole(roles, 'Administrator') || hasPermission(permissions, 'ManageTransactions') || item.userId === userId,
    [roles, permissions, userId]
  );

  const handleEdit = useCallback(
    (item: RecurringTransaction) => navigation.navigate('transactionForm', { recurringTransaction: item }),
    [navigation]
  );

  const handleTogglePause = useCallback(
    (item: RecurringTransaction) => {
      setPaused(
        { recurringTransactionId: item.recurringTransactionId, paused: item.status !== 'Paused' },
        { onSuccess: () => queryClient.invalidateQueries({ queryKey: ['recurringTransactions'] }) }
      );
    },
    [setPaused, queryClient]
  );

  const handleEndReached = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  }, [refetch]);

  const handleDelete = () => {
    if (!itemToDelete) return;
    deleteRecurring(itemToDelete.recurringTransactionId, {
      onSuccess: () => {
        setItemToDelete(null);
        // The generated transactions stay (the API sets their link to null), so only the badge changes.
        queryClient.invalidateQueries({ queryKey: ['recurringTransactions'] });
        queryClient.invalidateQueries({ queryKey: ['transactions'] });
      },
    });
  };

  const hasData = !!data;

  return (
    <>
      <RecurringTransactionList
        items={items}
        isLoading={isLoading}
        errorMessage={isError && !hasData ? error.message : null}
        onRetry={() => refetch()}
        isRefreshing={isRefreshing}
        onRefresh={handleRefresh}
        onEndReached={handleEndReached}
        isFetchingNextPage={isFetchingNextPage}
        nextPageErrorMessage={isError && hasData ? error.message : null}
        onRetryNextPage={() => fetchNextPage()}
        actionErrorMessage={pauseError?.message ?? null}
        togglingPauseId={isTogglingPause ? (pauseVariables?.recurringTransactionId ?? null) : null}
        canModify={canModify}
        onEdit={handleEdit}
        onDelete={setItemToDelete}
        onTogglePause={handleTogglePause}
      />
      <ConfirmDialog
        open={itemToDelete !== null}
        onOpenChange={(open) => !open && setItemToDelete(null)}
        title={t('recurring.deleteTitle')}
        description={t('recurring.deleteConfirm', { name: itemToDelete?.description ?? '' })}
        isConfirming={isDeleting}
        errorMessage={deleteError?.message}
        onOpen={resetDelete}
        onConfirm={handleDelete}
      />
    </>
  );
}
