import { useMutation } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { api } from '@/api/api';
import { toAppError } from '@/api/to-app-error';
import { AppError } from '@/errors/AppError';
import { t } from '@/i18n';
import type { ApiResponse } from '@/types/entities/api-response';

import type { InterpretedItem } from './voice-item';

export interface InterpretSpeechResponse {
  items: InterpretedItem[];
  // The part of the speech that did not become an entry (null when everything did).
  unrecognized: string | null;
}

// 429 (30 speeches a day) and 503 (AI off) get their own text; the rest follows the usual error mapping.
function toInterpretError(error: unknown): AppError {
  if (isAxiosError(error)) {
    if (error.response?.status === 429) return new AppError(t('voice.errors.limit'));
    if (error.response?.status === 503) return new AppError(t('voice.errors.unavailable'));
  }
  return toAppError(error);
}

export async function interpretSpeech(text: string) {
  try {
    const { data } = await api.post<ApiResponse<InterpretSpeechResponse> | InterpretSpeechResponse>(
      '/assistant/interpret',
      { text }
    );
    // The API wraps replies as { message, data }; the contract shows the bare body, so accept both.
    const body = 'data' in data && data.data ? data.data : (data as InterpretSpeechResponse);
    return { items: body.items ?? [], unrecognized: body.unrecognized ?? null };
  } catch (error) {
    throw toInterpretError(error);
  }
}

export function useInterpretSpeech() {
  return useMutation({
    mutationFn: interpretSpeech,
  });
}
