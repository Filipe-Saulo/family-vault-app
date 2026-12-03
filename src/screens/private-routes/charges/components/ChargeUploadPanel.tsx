import { Camera, FileText, Image as ImageIcon } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import type { UploadStatus } from '@/lib/charge-upload-status';
import type { Charge, ChargeFailure } from '@/types/entities/charge';

import type { UploadSource } from '../containers/use-charge-upload';

interface ChargeUploadPanelProps {
  onPick: (source: UploadSource) => void;
  onClear: () => void;
  onReview: (charge: Charge) => void;
  onInformPassword: (failure: ChargeFailure) => void;
  onRetryStatus: () => void;
  isUploading: boolean;
  errorMessage: string | null;
  isTracking: boolean;
  source: UploadSource | null;
  status: UploadStatus | undefined;
  statusErrorMessage: string | null;
  timedOut: boolean;
}

function StatusMessage({
  status,
  statusErrorMessage,
  timedOut,
  source,
  onReview,
  onInformPassword,
  onRetryStatus,
}: Pick<
  ChargeUploadPanelProps,
  'status' | 'statusErrorMessage' | 'timedOut' | 'source' | 'onReview' | 'onInformPassword' | 'onRetryStatus'
>) {
  const { t } = useTranslation();
  if (status?.kind === 'ready') {
    return (
      <View className="gap-2">
        <Text className="text-sm text-success">{t('chargeUpload.ready')}</Text>
        <Button size="sm" onPress={() => onReview(status.charge)}>
          <Text>{t('chargeUpload.reviewNow')}</Text>
        </Button>
      </View>
    );
  }
  if (status?.kind === 'already-handled') {
    return (
      <Text className="text-sm">
        {status.charge.status === 'Confirmed' ? t('chargeUpload.alreadyConfirmed') : t('chargeUpload.alreadyDismissed')}
      </Text>
    );
  }
  if (status?.kind === 'not-a-charge') {
    return (
      <Text className="text-sm">
        {source === 'file' ? t('chargeUpload.notAChargeFile') : t('chargeUpload.notAChargePhoto')}
      </Text>
    );
  }
  if (status?.kind === 'duplicate') {
    return <Text className="text-sm">{t('chargeUpload.duplicate')}</Text>;
  }
  if (status?.kind === 'password-required') {
    const { failure } = status;
    return (
      <View className="gap-2">
        <Text className="text-sm text-error">{failure.failureReason ?? t('chargeFailure.processFailed')}</Text>
        <Button size="sm" onPress={() => onInformPassword(failure)}>
          <Text>{t('chargeFailure.informPassword')}</Text>
        </Button>
      </View>
    );
  }
  if (status?.kind === 'failed') {
    return (
      <View className="gap-1">
        <Text className="text-sm text-error">{status.reason}</Text>
        <Text variant="muted" className="text-xs">
          {t('chargeUpload.sendAnother')}
        </Text>
      </View>
    );
  }
  if (statusErrorMessage && !timedOut) {
    return <ErrorState message={statusErrorMessage} onRetry={onRetryStatus} />;
  }
  if (timedOut) {
    return (
      <Text variant="muted" className="text-sm">
        {t('chargeUpload.slow')}
      </Text>
    );
  }
  return (
    <View className="flex-row items-center gap-2">
      <ActivityIndicator />
      <Text className="text-sm">{t('chargeUpload.reading')}</Text>
    </View>
  );
}

export function ChargeUploadPanel({
  onPick,
  onClear,
  onReview,
  onInformPassword,
  onRetryStatus,
  isUploading,
  errorMessage,
  isTracking,
  source,
  status,
  statusErrorMessage,
  timedOut,
}: ChargeUploadPanelProps) {
  const { t } = useTranslation();
  return (
    <Card className="mb-4">
      <CardContent className="gap-3">
        <Text className="font-medium">{t('chargeUpload.title')}</Text>
        <View className="flex-row gap-2">
          <Button
            className="flex-1"
            variant="outline"
            size="sm"
            disabled={isUploading}
            accessibilityLabel={t('chargeUpload.fileA11y')}
            onPress={() => onPick('file')}>
            <Icon as={FileText} />
            <Text>{t('chargeUpload.file')}</Text>
          </Button>
          <Button
            className="flex-1"
            variant="outline"
            size="sm"
            disabled={isUploading}
            accessibilityLabel={t('chargeUpload.cameraA11y')}
            onPress={() => onPick('camera')}>
            <Icon as={Camera} />
            <Text>{t('chargeUpload.camera')}</Text>
          </Button>
          <Button
            className="flex-1"
            variant="outline"
            size="sm"
            disabled={isUploading}
            accessibilityLabel={t('chargeUpload.galleryA11y')}
            onPress={() => onPick('library')}>
            <Icon as={ImageIcon} />
            <Text>{t('chargeUpload.gallery')}</Text>
          </Button>
        </View>

        {isUploading && (
          <View className="flex-row items-center gap-2">
            <ActivityIndicator />
            <Text className="text-sm">{t('common.sending')}</Text>
          </View>
        )}

        {errorMessage && <Text className="text-sm text-error">{errorMessage}</Text>}

        {isTracking && (
          <StatusMessage
            status={status}
            statusErrorMessage={statusErrorMessage}
            timedOut={timedOut}
            source={source}
            onReview={onReview}
            onInformPassword={onInformPassword}
            onRetryStatus={onRetryStatus}
          />
        )}

        {(isTracking || errorMessage) && !isUploading && (
          <Button variant="ghost" size="sm" onPress={onClear}>
            <Text>{t('common.close')}</Text>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
