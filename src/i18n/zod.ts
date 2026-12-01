import { t } from '@/i18n';

/** Lazy zod message: resolved when the validation runs, so it follows the current language. */
export const msg = (key: string) => ({ error: () => t(key) });
