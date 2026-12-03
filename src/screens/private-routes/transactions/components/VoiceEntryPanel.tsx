import { Mic, Square } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

import type { SpeechLanguage } from '@/services/assistant/speech-languages';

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
  languages: SpeechLanguage[];
  lastLanguage: string;
  onChooseLanguage: (tag: string) => void;
  onCancelChoice: () => void;
  onSend: () => void;
  onCancelListening: () => void;
  onRestartListening: () => void;
  onOpenForm: () => void;
  onDismiss: () => void;
}

// Live text while speaking, "understanding" while the API answers, and the error/notice with its way out.
export function VoiceEntryPanel({
  status,
  transcript,
  notice,
  languages,
  lastLanguage,
  onChooseLanguage,
  onCancelChoice,
  onSend,
  onCancelListening,
  onRestartListening,
  onOpenForm,
  onDismiss,
}: VoiceEntryPanelProps) {
  const { t } = useTranslation();

  if (status === 'idle' && !notice) return null;

  return (
    <Card className="mb-3">
      <CardContent className="gap-2">
        {status === 'choosing' && (
          <>
            <Text className="font-medium">{t('voice.chooseLanguage')}</Text>
            <View className="flex-row gap-2">
              {languages.map((language) => (
                <Button
                  key={language.tag}
                  className="flex-1"
                  variant={language.tag === lastLanguage ? 'default' : 'outline'}
                  onPress={() => onChooseLanguage(language.tag)}>
                  <Icon as={Mic} />
                  <Text>{language.name}</Text>
                </Button>
              ))}
            </View>
            <View className="flex-row justify-end">
              <Button variant="ghost" size="sm" onPress={onCancelChoice}>
                <Text>{t('voice.cancel')}</Text>
              </Button>
            </View>
          </>
        )}
        {status === 'listening' && (
          <>
            <Text className="font-medium">{t('voice.listening')}</Text>
            <Text variant="muted" accessibilityLiveRegion="polite">
              {transcript || t('voice.hint')}
            </Text>
            <View className="flex-row justify-end gap-2">
              <Button variant="ghost" size="sm" onPress={onCancelListening}>
                <Text>{t('voice.cancel')}</Text>
              </Button>
              <Button variant="outline" size="sm" onPress={onRestartListening}>
                <Text>{t('voice.restart')}</Text>
              </Button>
              <Button size="sm" onPress={onSend}>
                <Text>{t('voice.send')}</Text>
              </Button>
            </View>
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
