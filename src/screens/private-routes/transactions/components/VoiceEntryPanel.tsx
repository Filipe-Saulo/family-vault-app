import { Mic, Square } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

import type { VoiceNotice, VoiceStatus } from '../containers/useVoiceEntry';

interface VoiceEntryButtonProps {
  status: VoiceStatus;
  onPress: () => void;
}

// Microphone in the header: tap to listen, tap again to stop.
export function VoiceEntryButton({ status, onPress }: VoiceEntryButtonProps) {
  const { t } = useTranslation();
  const listening = status === 'listening';

  return (
    <Button
      size="icon"
      variant={listening ? 'destructive' : 'outline'}
      disabled={status === 'interpreting'}
      accessibilityRole="button"
      accessibilityLabel={listening ? t('voice.stop') : t('voice.start')}
      onPress={onPress}>
      <Icon as={listening ? Square : Mic} />
    </Button>
  );
}

interface VoiceEntryPanelProps {
  status: VoiceStatus;
  transcript: string;
  notice: VoiceNotice | null;
  onOpenForm: () => void;
  onDismiss: () => void;
}

// Live text while speaking, "understanding" while the API answers, and the error/notice with its way out.
export function VoiceEntryPanel({ status, transcript, notice, onOpenForm, onDismiss }: VoiceEntryPanelProps) {
  const { t } = useTranslation();

  if (status === 'idle' && !notice) return null;

  return (
    <Card className="mb-3">
      <CardContent className="gap-2">
        {status === 'listening' && (
          <>
            <Text className="font-medium">{t('voice.listening')}</Text>
            <Text variant="muted" accessibilityLiveRegion="polite">
              {transcript || t('voice.hint')}
            </Text>
          </>
        )}
        {status === 'interpreting' && (
          <View className="flex-row items-center gap-2">
            <ActivityIndicator />
            <Text variant="muted">{t('voice.interpreting')}</Text>
          </View>
        )}
        {status === 'idle' && notice && (
          <>
            <Text className="text-error" accessibilityRole="alert">
              {notice.message}
            </Text>
            <View className="flex-row justify-end gap-2">
              <Button variant="ghost" size="sm" onPress={onDismiss}>
                <Text>{t('voice.dismiss')}</Text>
              </Button>
              {notice.offerForm && (
                <Button size="sm" onPress={onOpenForm}>
                  <Text>{t('voice.openForm')}</Text>
                </Button>
              )}
            </View>
          </>
        )}
      </CardContent>
    </Card>
  );
}
