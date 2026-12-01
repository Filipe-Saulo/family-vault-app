import { ActivityIndicator, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { formatUtcDateTime, isGmailScanFinished } from '@/lib/gmail';
import type { GmailIgnoredSender, GmailScan, GmailStatus } from '@/types/entities/gmail';

interface GmailPanelProps {
  status: GmailStatus | undefined;
  isStatusLoading: boolean;
  statusErrorMessage: string | null;
  onRetryStatus: () => void;
  onConnect: () => void;
  isConnecting: boolean;
  connectErrorMessage: string | null;
  onStartScan: () => void;
  isStartingScan: boolean;
  startScanErrorMessage: string | null;
  scan: GmailScan | undefined;
  isTrackingScan: boolean;
  isScanning: boolean;
  scanTimedOut: boolean;
  /** The Initial scan is only followed through the status, for a while; one that failed never completes. */
  initialScanTimedOut: boolean;
  scanErrorMessage: string | null;
  onRetryScan: () => void;
  onClearScan: () => void;
  onDisconnect: () => void;
  showIgnoredSenders: boolean;
  onToggleIgnoredSenders: () => void;
  ignoredSenders: GmailIgnoredSender[] | undefined;
  isIgnoredSendersLoading: boolean;
  ignoredSendersErrorMessage: string | null;
  onRetryIgnoredSenders: () => void;
  onRemoveIgnoredSender: (id: number) => void;
  removingIgnoredSenderId: number | null;
  removeIgnoredSenderErrorMessage: string | null;
}

function ScanProgress({
  scan,
  scanTimedOut,
  scanErrorMessage,
  onRetryScan,
}: Pick<GmailPanelProps, 'scan' | 'scanTimedOut' | 'scanErrorMessage' | 'onRetryScan'>) {
  const { t } = useTranslation();
  if (scan?.status === 'Failed') {
    return <Text className="text-sm text-error">{t('gmail.scanFailed')}</Text>;
  }
  if (isGmailScanFinished(scan)) {
    return (
      <Text className="text-sm text-success">
        {scan?.found ? t('gmail.scanDone', { count: scan.found }) : t('gmail.noNewBills')}
      </Text>
    );
  }
  if (scanTimedOut) {
    return (
      <Text variant="muted" className="text-sm">
        {t('gmail.scanSlow')}
      </Text>
    );
  }
  if (scanErrorMessage) {
    return <ErrorState message={scanErrorMessage} onRetry={onRetryScan} />;
  }
  return (
    <View className="flex-row items-center gap-2">
      <ActivityIndicator />
      <Text className="text-sm">
        {scan && scan.found > 0 ? t('gmail.reading', { processed: scan.processed, found: scan.found }) : t('gmail.searching')}
      </Text>
    </View>
  );
}

function IgnoredSenders({
  ignoredSenders,
  isIgnoredSendersLoading,
  ignoredSendersErrorMessage,
  onRetryIgnoredSenders,
  onRemoveIgnoredSender,
  removingIgnoredSenderId,
  removeIgnoredSenderErrorMessage,
}: Pick<
  GmailPanelProps,
  | 'ignoredSenders'
  | 'isIgnoredSendersLoading'
  | 'ignoredSendersErrorMessage'
  | 'onRetryIgnoredSenders'
  | 'onRemoveIgnoredSender'
  | 'removingIgnoredSenderId'
  | 'removeIgnoredSenderErrorMessage'
>) {
  const { t } = useTranslation();
  if (isIgnoredSendersLoading) return <ActivityIndicator />;
  if (ignoredSendersErrorMessage) {
    return <ErrorState message={ignoredSendersErrorMessage} onRetry={onRetryIgnoredSenders} />;
  }
  if (!ignoredSenders?.length) {
    return (
      <Text variant="muted" className="text-sm">
        {t('gmail.noIgnored')}
      </Text>
    );
  }
  return (
    <ScrollView className="max-h-40" contentContainerClassName="gap-2" nestedScrollEnabled>
      {ignoredSenders.map((item) => (
        <View key={item.id} className="flex-row items-center justify-between gap-2">
          <Text className="flex-1 text-sm" numberOfLines={1}>
            {item.sender}
          </Text>
          <Button
            variant="outline"
            size="sm"
            disabled={removingIgnoredSenderId !== null}
            accessibilityLabel={t('gmail.undoIgnoreA11y', { sender: item.sender })}
            onPress={() => onRemoveIgnoredSender(item.id)}>
            <Text>{removingIgnoredSenderId === item.id ? t('gmail.undoing') : t('gmail.undo')}</Text>
          </Button>
        </View>
      ))}
      {removeIgnoredSenderErrorMessage && <Text className="text-sm text-error">{removeIgnoredSenderErrorMessage}</Text>}
    </ScrollView>
  );
}

export function GmailPanel(props: GmailPanelProps) {
  const { t } = useTranslation();
  const {
    status,
    isStatusLoading,
    statusErrorMessage,
    onRetryStatus,
    onConnect,
    isConnecting,
    connectErrorMessage,
    onStartScan,
    isStartingScan,
    startScanErrorMessage,
    isTrackingScan,
    isScanning,
    initialScanTimedOut,
    onClearScan,
    onDisconnect,
    showIgnoredSenders,
    onToggleIgnoredSenders,
  } = props;

  if (isStatusLoading) {
    return (
      <Card className="mb-4">
        <CardContent className="items-center">
          <ActivityIndicator />
        </CardContent>
      </Card>
    );
  }

  if (statusErrorMessage || !status) {
    return (
      <Card className="mb-4">
        <CardContent>
          <ErrorState
            message={statusErrorMessage ?? t('gmail.statusFailed')}
            onRetry={onRetryStatus}
          />
        </CardContent>
      </Card>
    );
  }

  const hasConnection = status.status !== null;
  const isInitialScanRunning = status.connected && !status.initialScanCompletedAt;

  return (
    <Card className="mb-4">
      <CardContent className="gap-3">
        <Text className="font-medium">Gmail</Text>

        {!status.connected && (
          <>
            <Text variant="muted" className="text-sm">
              {status.status === 'Revoked'
                ? t('gmail.revokedHint')
                : t('gmail.connectHint')}
            </Text>
            <Button size="sm" disabled={isConnecting} onPress={onConnect}>
              <Text>
                {isConnecting
                  ? t('gmail.openingGoogle')
                  : status.status === 'Revoked'
                    ? t('gmail.reconnect')
                    : t('gmail.connect')}
              </Text>
            </Button>
          </>
        )}

        {status.connected && (
          <>
            {status.googleEmail && (
              <Text variant="muted" className="text-sm">
                {t('gmail.connectedAs', { email: status.googleEmail })}
              </Text>
            )}
            {isInitialScanRunning && initialScanTimedOut ? (
              <Text variant="muted" className="text-sm">
                {t('gmail.initialSlow')}
              </Text>
            ) : isInitialScanRunning ? (
              <View className="flex-row items-center gap-2">
                <ActivityIndicator />
                <Text className="flex-1 text-sm">{t('gmail.initialRunning')}</Text>
              </View>
            ) : (
              <Text variant="muted" className="text-sm">
                {status.syncedUntil
                  ? t('gmail.lastScan', { date: formatUtcDateTime(status.syncedUntil) })
                  : t('gmail.noScanYet')}
              </Text>
            )}
            <Button
              size="sm"
              disabled={isStartingScan || isScanning || (isInitialScanRunning && !initialScanTimedOut)}
              onPress={onStartScan}>
              <Text>{isStartingScan ? t('gmail.starting') : t('gmail.scanNow')}</Text>
            </Button>
            {startScanErrorMessage && <Text className="text-sm text-error">{startScanErrorMessage}</Text>}
            {isTrackingScan && (
              <>
                <ScanProgress {...props} />
                {!isScanning && (
                  <Button variant="ghost" size="sm" onPress={onClearScan}>
                    <Text>{t('common.close')}</Text>
                  </Button>
                )}
              </>
            )}
          </>
        )}

        {connectErrorMessage && <Text className="text-sm text-error">{connectErrorMessage}</Text>}

        {hasConnection && (
          <View className="flex-row gap-2">
            <Button className="flex-1" variant="ghost" size="sm" onPress={onToggleIgnoredSenders}>
              <Text>{showIgnoredSenders ? t('gmail.hideIgnored') : t('gmail.ignoredSenders')}</Text>
            </Button>
            <Button className="flex-1" variant="ghost" size="sm" onPress={onDisconnect}>
              <Text>{t('gmail.disconnect')}</Text>
            </Button>
          </View>
        )}

        {hasConnection && showIgnoredSenders && <IgnoredSenders {...props} />}
      </CardContent>
    </Card>
  );
}
