import { memo, useCallback, type ReactElement } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { formatShortDateTime } from '@/lib/gmail';

import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { formatAttemptsRemaining, isPasswordRequired, parseReceivedAt } from '@/lib/charge-upload-failure';
import type { ChargeFailure } from '@/types/entities/charge';

function formatReceivedAt(value: string): string {
  const date = parseReceivedAt(value);
  return date ? formatShortDateTime(date) : value.slice(0, 10);
}

interface ChargeFailureRowProps {
  failure: ChargeFailure;
  isResending: boolean;
  onResend: () => void;
  onInformPassword: (failure: ChargeFailure) => void;
  onInformAmount: (failure: ChargeFailure) => void;
}

const ChargeFailureRow = memo(function ChargeFailureRow({
  failure,
  isResending,
  onResend,
  onInformPassword,
  onInformAmount,
}: ChargeFailureRowProps) {
  const { t } = useTranslation();
  const isUpload = failure.source === 'Upload';
  const needsPassword = isPasswordRequired(failure);
  const attempts = needsPassword ? formatAttemptsRemaining(failure.passwordAttemptsRemaining) : null;

  return (
    <Card>
      <CardContent className="gap-2">
        <Text className="font-medium">{failure.failureReason ?? t('chargeFailure.processFailed')}</Text>
        <Text variant="muted" className="text-xs">
          {isUpload
            ? t('chargeFailure.sentOn', { date: formatReceivedAt(failure.receivedAt) })
            : t('chargeFailure.fromOn', {
                sender: failure.sender ?? t('chargeFailure.unknownSender'),
                date: formatReceivedAt(failure.receivedAt),
              })}
        </Text>
        {needsPassword ? (
          <>
            {attempts && (
              <Text variant="muted" className="text-xs">
                {attempts}
              </Text>
            )}
            <View className="flex-row gap-2">
              <Button
                className="flex-1"
                variant="outline"
                size="sm"
                accessibilityRole="button"
                accessibilityLabel={t('chargeFailure.informPasswordA11y')}
                onPress={() => onInformPassword(failure)}>
                <Text>{t('chargeFailure.informPassword')}</Text>
              </Button>
              <Button
                className="flex-1"
                variant="outline"
                size="sm"
                accessibilityRole="button"
                accessibilityLabel={t('chargeFailure.informAmountA11y')}
                onPress={() => onInformAmount(failure)}>
                <Text>{t('chargeFailure.informAmount')}</Text>
              </Button>
            </View>
          </>
        ) : (
          <>
            <Text variant="muted" className="text-xs">
              {isUpload ? t('chargeFailure.manualOrRetry') : t('chargeFailure.manualOnly')}
            </Text>
            {isUpload && (
              <Button
                variant="outline"
                size="sm"
                disabled={isResending}
                accessibilityRole="button"
                accessibilityLabel={t('chargeFailure.chooseFileA11y')}
                onPress={onResend}>
                <Text>{t('chargeFailure.chooseFile')}</Text>
              </Button>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
});

interface ChargeFailureListProps {
  /** Scrolls together with the list (the panels above it), so the list never shrinks to a strip. */
  header?: ReactElement;
  failures: ChargeFailure[];
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  isRefreshing: boolean;
  onRefresh: () => void;
  onEndReached: () => void;
  isFetchingNextPage: boolean;
  nextPageErrorMessage: string | null;
  onRetryNextPage: () => void;
  isResending: boolean;
  onResend: () => void;
  onInformPassword: (failure: ChargeFailure) => void;
  onInformAmount: (failure: ChargeFailure) => void;
}

const keyExtractor = (item: ChargeFailure) => String(item.documentId);

export function ChargeFailureList({
  header,
  failures,
  isLoading,
  errorMessage,
  onRetry,
  isRefreshing,
  onRefresh,
  onEndReached,
  isFetchingNextPage,
  nextPageErrorMessage,
  onRetryNextPage,
  isResending,
  onResend,
  onInformPassword,
  onInformAmount,
}: ChargeFailureListProps) {
  const { t } = useTranslation();
  const renderItem = useCallback(
    ({ item }: { item: ChargeFailure }) => (
      <ChargeFailureRow
        failure={item}
        isResending={isResending}
        onResend={onResend}
        onInformPassword={onInformPassword}
        onInformAmount={onInformAmount}
      />
    ),
    [isResending, onResend, onInformPassword, onInformAmount]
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
      {t('chargeFailure.empty')}
    </Text>
  );

  return (
    <FlatList
      data={isBlocked ? [] : failures}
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
