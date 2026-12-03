import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { TourTarget } from '@/components/tour/TourTarget';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Text } from '@/components/ui/text';
import { formatCurrency } from '@/lib/format';
import { formatDateOnlyBR } from '@/lib/month-range';
import type { ChargesStackRoutes } from '@/navigation/private-routes/charges-stack/chargesRoutes';
import { useCategoriesLookup } from '@/services/category/lookup-categories-service';
import { useCheckChargeDuplicates } from '@/services/charge/check-charge-duplicates-service';
import { useConfirmCharge } from '@/services/charge/confirm-charge-service';
import { useChargeFailures } from '@/services/charge/list-charge-failures-service';
import { useCharges } from '@/services/charge/list-charges-service';
import { useUseExistingCharge, type UseExistingChargePayload } from '@/services/charge/use-existing-charge-service';
import type { Charge, ChargeDuplicateMatch, ChargeFailure } from '@/types/entities/charge';
import { PurposeCode } from '@/types/enums/purpose-code';

import { ChargeFailureList } from '../components/ChargeFailureList';
import { ChargeList, getQuickApproval } from '../components/ChargeList';
import { ChargeUploadPanel } from '../components/ChargeUploadPanel';
import { GmailPanel } from '../components/GmailPanel';
import { confirmedNotice } from './ChargeReviewContainer';
import { useChargeUpload } from './use-charge-upload';
import { useGmail } from './use-gmail';

const PAGE_SIZE = 20;

type ChargesView = 'pending' | 'failures';

function useRefreshing(refetch: () => Promise<unknown>) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  }, [refetch]);
  return { isRefreshing, onRefresh };
}

type QuickApproval = NonNullable<ReturnType<typeof getQuickApproval>>;

/** The tapped bill waiting for the user to decide what to do about a possible duplicate. */
interface DuplicatePrompt {
  charge: Charge;
  payload: QuickApproval;
  match: ChargeDuplicateMatch;
}

function withoutKey<V>(map: ReadonlyMap<number, V>, key: number): ReadonlyMap<number, V> {
  if (!map.has(key)) return map;
  const next = new Map(map);
  next.delete(key);
  return next;
}

export function ChargesContainer() {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<ChargesStackRoutes>>();
  const route = useRoute<RouteProp<ChargesStackRoutes, 'charges'>>();
  const notice = route.params?.notice;
  const [view, setView] = useState<ChargesView>('pending');
  const upload = useChargeUpload();

  // Coming back with a notice (bill confirmed, dismissed, password accepted) shows "Para revisar", even when the
  // bill was opened from the upload panel with "Falharam" open. Depends on the params object, not on the text, so
  // the same notice twice in a row also switches.
  const params = route.params;
  const [seenParams, setSeenParams] = useState(params);
  if (params !== seenParams) {
    setSeenParams(params);
    if (params?.notice) setView('pending');
  }
  const gmail = useGmail();

  const pending = useCharges({ status: 'PendingReview', pageSize: PAGE_SIZE });
  const failures = useChargeFailures({ pageSize: PAGE_SIZE });

  const charges = useMemo(() => pending.data?.pages.flatMap((page) => page.items) ?? [], [pending.data]);
  const failureItems = useMemo(() => failures.data?.pages.flatMap((page) => page.items) ?? [], [failures.data]);

  const pendingRefresh = useRefreshing(pending.refetch);
  const failuresRefresh = useRefreshing(failures.refetch);

  // "Aprovar" confirms the bill as read, with the category the AI suggested; "Revisar" stays for any change.
  const queryClient = useQueryClient();
  const { data: categoriesLookup } = useCategoriesLookup();
  const expenseCategoryNames = useMemo(
    () =>
      new Map(
        (categoriesLookup ?? [])
          .filter((category) => category.purpose.code === PurposeCode.Expense)
          .map((category) => [category.categoryId, category.description])
      ),
    [categoriesLookup]
  );
  const { mutateAsync: confirmCharge } = useConfirmCharge();
  // Each card approves on its own: only the tapped one shows "Aprovando...", the others stay usable.
  const [approvingChargeIds, setApprovingChargeIds] = useState<ReadonlySet<number>>(new Set());
  const [approveErrors, setApproveErrors] = useState<ReadonlyMap<number, string>>(new Map());
  // State only updates on the next render: two quick taps on the same card would both pass a state check.
  const approvingRef = useRef(new Set<number>());

  const { mutateAsync: checkDuplicates } = useCheckChargeDuplicates();
  const { mutateAsync: applyExisting } = useUseExistingCharge();
  const [duplicatePrompt, setDuplicatePrompt] = useState<DuplicatePrompt | null>(null);

  const releaseCharge = useCallback((chargeId: number) => {
    approvingRef.current.delete(chargeId);
    setApprovingChargeIds((current) => {
      const next = new Set(current);
      next.delete(chargeId);
      return next;
    });
  }, []);

  // Runs the chosen action for a card already marked as approving: confirm, or confirm through the existing one.
  // mutateAsync, not mutate's callbacks: those are dropped if the screen unmounts mid-request, and the
  // transactions and dashboard would then miss the new expense.
  const runApproval = useCallback(
    async (charge: Charge, payload: QuickApproval, existing?: UseExistingChargePayload) => {
      const { chargeId } = charge;
      let confirmed = false;
      try {
        if (existing) await applyExisting({ chargeId, payload: existing });
        else await confirmCharge({ chargeId, payload });
        confirmed = true;
      } catch (error) {
        // toAppError in the service always throws an Error with a message for the user.
        setApproveErrors((current) => new Map(current).set(chargeId, (error as Error).message));
      } finally {
        releaseCharge(chargeId);
        // Also on error: a 409 means it was already handled elsewhere, and the list should drop it.
        queryClient.invalidateQueries({ queryKey: ['charges'] });
      }
      if (confirmed) {
        // Approving a new suggested category creates it on the server.
        queryClient.invalidateQueries({ queryKey: ['categories'] });
        queryClient.invalidateQueries({ queryKey: ['transactions'] });
        queryClient.invalidateQueries({ queryKey: ['dashboardSummary'] });
        navigation.setParams({ notice: confirmedNotice() });
      }
    },
    [confirmCharge, applyExisting, navigation, queryClient, releaseCharge]
  );

  const handleApprove = useCallback(
    async (charge: Charge) => {
      const { chargeId } = charge;
      const payload = getQuickApproval(charge, expenseCategoryNames);
      if (!payload || approvingRef.current.has(chargeId)) return;
      approvingRef.current.add(chargeId);
      setApproveErrors((current) => withoutKey(current, chargeId));
      setApprovingChargeIds((current) => new Set(current).add(chargeId));
      try {
        const { matches } = await checkDuplicates(chargeId);
        if (matches.length > 0) {
          // The card stays "Aprovando..." behind the dialog until the user decides.
          setDuplicatePrompt({ charge, payload, match: matches[0] });
          return;
        }
      } catch (error) {
        setApproveErrors((current) => new Map(current).set(chargeId, (error as Error).message));
        releaseCharge(chargeId);
        return;
      }
      await runApproval(charge, payload);
    },
    [checkDuplicates, expenseCategoryNames, releaseCharge, runApproval]
  );

  const closeDuplicatePrompt = () => {
    if (!duplicatePrompt) return;
    releaseCharge(duplicatePrompt.charge.chargeId);
    setDuplicatePrompt(null);
  };

  const handleApproveAnyway = () => {
    if (!duplicatePrompt) return;
    const { charge, payload } = duplicatePrompt;
    setDuplicatePrompt(null);
    runApproval(charge, payload);
  };

  const handleUseExisting = () => {
    if (!duplicatePrompt) return;
    const { charge, payload, match } = duplicatePrompt;
    setDuplicatePrompt(null);
    runApproval(charge, payload, match.kind === 'Transaction' ? { transactionId: match.id } : { chargeId: match.id });
  };

  const handleReview = useCallback(
    (charge: Charge) => {
      navigation.navigate('chargeReview', { charge });
    },
    [navigation]
  );

  const handleInformPassword = useCallback(
    (failure: ChargeFailure) => {
      navigation.navigate('chargePassword', { failure });
    },
    [navigation]
  );

  // The document leaves PasswordRequired once the password is sent: close the panel so it doesn't keep a stale state.
  const { clear: clearUpload } = upload;
  const handleUploadInformPassword = useCallback(
    (failure: ChargeFailure) => {
      clearUpload();
      handleInformPassword(failure);
    },
    [clearUpload, handleInformPassword]
  );

  const handleInformAmount = useCallback(
    (failure: ChargeFailure) => {
      navigation.navigate('chargeManual', { failure });
    },
    [navigation]
  );

  const { hasNextPage: pendingHasNext, isFetchingNextPage: pendingFetchingNext, fetchNextPage: pendingNext } = pending;
  const handlePendingEndReached = useCallback(() => {
    if (pendingHasNext && !pendingFetchingNext) pendingNext();
  }, [pendingHasNext, pendingFetchingNext, pendingNext]);

  const {
    hasNextPage: failuresHasNext,
    isFetchingNextPage: failuresFetchingNext,
    fetchNextPage: failuresNext,
  } = failures;
  const handleFailuresEndReached = useCallback(() => {
    if (failuresHasNext && !failuresFetchingNext) failuresNext();
  }, [failuresHasNext, failuresFetchingNext, failuresNext]);

  const { start } = upload;
  const handleResend = useCallback(() => start('file'), [start]);

  // A failed refetch/next page keeps the loaded pages; only a failed first load blocks the list.
  const pendingHasData = !!pending.data;
  const failuresHasData = !!failures.data;
  const failuresCount = failures.data?.pages[0]?.totalCount ?? 0;

  // Everything above the list scrolls with it: with the Gmail and upload messages open, a fixed header left the
  // list a strip of the screen.
  const header = (
    <View>
      <TourTarget id="billsImport">
        <GmailPanel
          status={gmail.status.data}
          isStatusLoading={gmail.status.isLoading}
          statusErrorMessage={gmail.status.isError && !gmail.status.data ? gmail.status.error.message : null}
          onRetryStatus={() => gmail.status.refetch()}
          onConnect={gmail.connect}
          isConnecting={gmail.isConnecting}
          connectErrorMessage={gmail.connectErrorMessage}
          onStartScan={gmail.startScan}
          isStartingScan={gmail.isStartingScan}
          startScanErrorMessage={gmail.startScanErrorMessage}
          scan={gmail.scan?.data}
          isTrackingScan={gmail.scan !== null}
          isScanning={gmail.isScanning}
          scanTimedOut={gmail.scanTimedOut}
          initialScanTimedOut={gmail.initialScanTimedOut}
          scanErrorMessage={gmail.scan?.isError ? gmail.scan.error.message : null}
          onRetryScan={() => gmail.scan?.refetch()}
          onClearScan={gmail.clearScan}
          onDisconnect={() => gmail.setIsDisconnectOpen(true)}
          showIgnoredSenders={gmail.showIgnoredSenders}
          onToggleIgnoredSenders={gmail.toggleIgnoredSenders}
          ignoredSenders={gmail.ignoredSenders.data}
          isIgnoredSendersLoading={gmail.ignoredSenders.isLoading}
          ignoredSendersErrorMessage={gmail.ignoredSenders.isError ? gmail.ignoredSenders.error.message : null}
          onRetryIgnoredSenders={() => gmail.ignoredSenders.refetch()}
          onRemoveIgnoredSender={gmail.removeIgnoredSender}
          removingIgnoredSenderId={gmail.removingIgnoredSenderId}
          removeIgnoredSenderErrorMessage={gmail.removeIgnoredSenderErrorMessage}
        />
        <ChargeUploadPanel
          onPick={upload.start}
          onClear={upload.clear}
          onReview={handleReview}
          onInformPassword={handleUploadInformPassword}
          onRetryStatus={upload.retryStatus}
          isUploading={upload.isUploading}
          errorMessage={upload.errorMessage}
          isTracking={upload.documentId !== null}
          source={upload.source}
          status={upload.status}
          statusErrorMessage={upload.statusErrorMessage}
          timedOut={upload.timedOut}
        />
      </TourTarget>

      {notice && (
        <View className="mb-4 flex-row items-center gap-2">
          <Text className="flex-1 text-sm">{notice}</Text>
          <Button
            variant="ghost"
            size="sm"
            accessibilityRole="button"
            accessibilityLabel={t('charges.closeNotice')}
            onPress={() => navigation.setParams({ notice: undefined })}>
            <Text>{t('common.ok')}</Text>
          </Button>
        </View>
      )}

      <View className="mb-4 flex-row gap-2">
        <Button
          className="flex-1"
          size="sm"
          variant={view === 'pending' ? 'default' : 'outline'}
          onPress={() => setView('pending')}>
          <Text>{t('charges.tabPending')}</Text>
        </Button>
        <Button
          className="flex-1"
          size="sm"
          variant={view === 'failures' ? 'default' : 'outline'}
          onPress={() => setView('failures')}>
          <Text>{failuresCount > 0 ? t('charges.tabFailedCount', { count: failuresCount }) : t('charges.tabFailed')}</Text>
        </Button>
      </View>
    </View>
  );

  return (
    <View className="flex-1">
      <ConfirmDialog
        open={gmail.isDisconnectOpen}
        onOpenChange={gmail.setIsDisconnectOpen}
        title={t('gmail.disconnectTitle')}
        description={t('gmail.disconnectDescription')}
        confirmLabel={t('gmail.disconnect')}
        confirmingLabel={t('gmail.disconnecting')}
        isConfirming={gmail.isDisconnecting}
        errorMessage={gmail.disconnectErrorMessage}
        onOpen={gmail.resetDisconnect}
        onConfirm={gmail.confirmDisconnect}
      />
      <Dialog open={duplicatePrompt !== null} onOpenChange={(open) => !open && closeDuplicatePrompt()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('charges.duplicateDialogTitle')}</DialogTitle>
            <DialogDescription>
              {duplicatePrompt
                ? t('charges.duplicateDialogDescription', {
                    description: duplicatePrompt.match.description,
                    amount: formatCurrency(duplicatePrompt.match.amount, duplicatePrompt.match.currency),
                    date: formatDateOnlyBR(duplicatePrompt.match.date.slice(0, 10)),
                  })
                : ''}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            {/* The footer is column-reverse on phones: the first button ends up at the bottom. */}
            <DialogClose asChild>
              <Button variant="outline">
                <Text>{t('common.cancel')}</Text>
              </Button>
            </DialogClose>
            <Button variant="outline" onPress={handleApproveAnyway}>
              <Text>{t('charges.approveAnyway')}</Text>
            </Button>
            <Button onPress={handleUseExisting}>
              <Text>{t('charges.approveUseExisting')}</Text>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {view === 'pending' ? (
        <ChargeList
          header={header}
          charges={charges}
          isLoading={pending.isLoading}
          errorMessage={pending.isError && !pendingHasData ? pending.error.message : null}
          onRetry={() => pending.refetch()}
          isRefreshing={pendingRefresh.isRefreshing}
          onRefresh={pendingRefresh.onRefresh}
          onEndReached={handlePendingEndReached}
          isFetchingNextPage={pending.isFetchingNextPage}
          nextPageErrorMessage={pending.isError && pendingHasData ? pending.error.message : null}
          onRetryNextPage={() => pending.fetchNextPage()}
          onReview={handleReview}
          expenseCategoryNames={expenseCategoryNames}
          onApprove={handleApprove}
          approvingChargeIds={approvingChargeIds}
          approveErrors={approveErrors}
        />
      ) : (
        <ChargeFailureList
          header={header}
          failures={failureItems}
          isLoading={failures.isLoading}
          errorMessage={failures.isError && !failuresHasData ? failures.error.message : null}
          onRetry={() => failures.refetch()}
          isRefreshing={failuresRefresh.isRefreshing}
          onRefresh={failuresRefresh.onRefresh}
          onEndReached={handleFailuresEndReached}
          isFetchingNextPage={failures.isFetchingNextPage}
          nextPageErrorMessage={failures.isError && failuresHasData ? failures.error.message : null}
          onRetryNextPage={() => failures.fetchNextPage()}
          isResending={upload.isUploading}
          onResend={handleResend}
          onInformPassword={handleInformPassword}
          onInformAmount={handleInformAmount}
        />
      )}
    </View>
  );
}
