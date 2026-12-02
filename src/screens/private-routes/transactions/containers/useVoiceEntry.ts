import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { getLocale } from '@/i18n';
import type { TransactionsStackRoutes } from '@/navigation/private-routes/transactions-stack/transactionsRoutes';
import { useInterpretSpeech } from '@/services/assistant/interpret-speech-service';

export type VoiceStatus = 'idle' | 'listening' | 'interpreting';

// What the notice under the header says; offerForm adds the way out to the manual form.
export interface VoiceNotice {
  message: string;
  offerForm: boolean;
}

// Tap to start, tap again to stop (Android also ends by itself on silence). The recognizer runs on the device;
// only the final text goes to the API.
export function useVoiceEntry(openForm: () => void) {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<TransactionsStackRoutes>>();
  const { mutate: interpret, isPending: isInterpreting } = useInterpretSpeech();

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [notice, setNotice] = useState<VoiceNotice | null>(null);
  // The recognizer reports "end" after an error too: the refs tell the two apart without a stale closure.
  const transcriptRef = useRef('');
  const failedRef = useRef(false);

  const fail = (message: string, offerForm = false) => {
    failedRef.current = true;
    setNotice({ message, offerForm });
  };

  useSpeechRecognitionEvent('result', (event) => {
    const text = event.results[0]?.transcript ?? '';
    transcriptRef.current = text;
    setTranscript(text);
  });

  useSpeechRecognitionEvent('error', (event) => {
    switch (event.error) {
      case 'aborted':
        return;
      case 'no-speech':
        fail(t('voice.nothingHeard'));
        return;
      case 'not-allowed':
        fail(t('voice.errors.permission'), true);
        return;
      case 'service-not-allowed':
      case 'language-not-supported':
        fail(t('voice.errors.recognitionUnavailable'), true);
        return;
      default:
        fail(t('voice.errors.recognitionFailed'));
    }
  });

  useSpeechRecognitionEvent('end', () => {
    setIsListening(false);
    const text = transcriptRef.current.trim();
    if (failedRef.current) return;
    if (!text) {
      setNotice({ message: t('voice.nothingHeard'), offerForm: false });
      return;
    }
    interpret(text, {
      onSuccess: ({ items, unrecognized }) => {
        if (items.length === 0) {
          setNotice({ message: t('voice.nothingUnderstood'), offerForm: true });
          return;
        }
        navigation.navigate('voiceReview', { items, unrecognized });
      },
      onError: (error) => setNotice({ message: error.message, offerForm: true }),
    });
  });

  const start = async () => {
    transcriptRef.current = '';
    failedRef.current = false;
    setTranscript('');
    setNotice(null);

    const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!permission.granted) {
      fail(t('voice.errors.permission'), true);
      return;
    }
    if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
      fail(t('voice.errors.recognitionUnavailable'), true);
      return;
    }
    setIsListening(true);
    ExpoSpeechRecognitionModule.start({ lang: getLocale(), interimResults: true, continuous: false });
  };

  const toggle = () => {
    if (isInterpreting) return;
    if (isListening) {
      ExpoSpeechRecognitionModule.stop();
      return;
    }
    void start();
  };

  const status: VoiceStatus = isInterpreting ? 'interpreting' : isListening ? 'listening' : 'idle';

  return {
    status,
    transcript,
    notice,
    toggle,
    dismissNotice: () => setNotice(null),
    openForm: () => {
      setNotice(null);
      openForm();
    },
  };
}
