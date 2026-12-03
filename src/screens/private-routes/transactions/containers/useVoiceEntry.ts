import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { getLocales } from 'expo-localization';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { secureStorage } from '@/lib/mmkv/mmkv-instance';
import type { TransactionsStackRoutes } from '@/navigation/private-routes/transactions-stack/transactionsRoutes';
import { getLanguage } from '@/i18n';
import { useInterpretSpeech } from '@/services/assistant/interpret-speech-service';
import { ENGLISH, speechLanguages } from '@/services/assistant/speech-languages';

const LAST_LANGUAGE_KEY = 'voice.lastLanguage';

export type VoiceStatus = 'idle' | 'choosing' | 'listening' | 'interpreting';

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
  const [isChoosing, setIsChoosing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [notice, setNotice] = useState<VoiceNotice | null>(null);
  // The recognizer reports "end" after an error too: the refs tell the two apart without a stale closure.
  // committedRef holds the finished phrases, interimRef the one being spoken; stopRequestedRef says the person
  // tapped to stop. Android ends recognition by itself on a pause: until the tap, the hook starts it again.
  const committedRef = useRef('');
  const interimRef = useRef('');
  const stopRequestedRef = useRef(false);
  // What to do when the recognizer ends after a Cancel or Start over tap instead of sending.
  const afterAbortRef = useRef<'none' | 'cancel' | 'restart'>('none');
  const failedRef = useRef(false);
  const langRef = useRef(ENGLISH);

  const fullText = () => [committedRef.current, interimRef.current].filter(Boolean).join(' ').trim();

  const listen = () =>
    ExpoSpeechRecognitionModule.start({ lang: langRef.current, interimResults: true, continuous: true });

  const fail = (message: string, offerForm = false) => {
    failedRef.current = true;
    setNotice({ message, offerForm });
  };

  useSpeechRecognitionEvent('result', (event) => {
    const text = (event.results[0]?.transcript ?? '').trim();
    if (event.isFinal) {
      committedRef.current = [committedRef.current, text].filter(Boolean).join(' ');
      interimRef.current = '';
    } else {
      interimRef.current = text;
    }
    setTranscript(fullText());
  });

  useSpeechRecognitionEvent('error', (event) => {
    switch (event.error) {
      case 'aborted':
        return;
      case 'no-speech':
      case 'speech-timeout':
        // A pause to breathe: not an error while the person has not tapped to stop.
        if (!stopRequestedRef.current) return;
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
    const afterAbort = afterAbortRef.current;
    afterAbortRef.current = 'none';
    if (afterAbort === 'cancel') {
      setIsListening(false);
      return;
    }
    if (afterAbort === 'restart') {
      committedRef.current = '';
      interimRef.current = '';
      setTranscript('');
      listen();
      return;
    }
    if (!stopRequestedRef.current && !failedRef.current) {
      // Ended on a pause: keep what was said and listen again.
      if (interimRef.current) {
        committedRef.current = fullText();
        interimRef.current = '';
      }
      listen();
      return;
    }
    setIsListening(false);
    const text = fullText();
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

  const start = async (lang: string) => {
    setIsChoosing(false);
    committedRef.current = '';
    interimRef.current = '';
    stopRequestedRef.current = false;
    afterAbortRef.current = 'none';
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
    langRef.current = lang;
    secureStorage.set(LAST_LANGUAGE_KEY, lang);
    listen();
  };

  const abortWith = (next: 'cancel' | 'restart') => {
    afterAbortRef.current = next;
    ExpoSpeechRecognitionModule.abort();
  };

  const send = () => {
    stopRequestedRef.current = true;
    ExpoSpeechRecognitionModule.stop();
  };

  const toggle = () => {
    if (isInterpreting) return;
    if (isListening) {
      send();
      return;
    }
    const options = speechLanguages(
      getLanguage(),
      getLocales().map((locale) => locale.languageTag),
    );
    if (options.length === 1) {
      void start(options[0].tag);
      return;
    }
    setNotice(null);
    setIsChoosing((choosing) => !choosing);
  };

  const languages = speechLanguages(
    getLanguage(),
    getLocales().map((locale) => locale.languageTag),
  );
  const lastLanguage = secureStorage.getString(LAST_LANGUAGE_KEY) ?? languages[0].tag;

  const status: VoiceStatus = isInterpreting
    ? 'interpreting'
    : isListening
      ? 'listening'
      : isChoosing
        ? 'choosing'
        : 'idle';

  return {
    status,
    transcript,
    notice,
    languages,
    lastLanguage,
    startIn: (lang: string) => void start(lang),
    cancelChoice: () => setIsChoosing(false),
    send,
    cancelListening: () => abortWith('cancel'),
    restartListening: () => abortWith('restart'),
    toggle,
    dismissNotice: () => setNotice(null),
    openForm: () => {
      setNotice(null);
      openForm();
    },
  };
}
