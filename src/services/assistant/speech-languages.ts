export const ENGLISH = 'en-US';
const NATIVE_NAMES: Record<string, string> = {
  pt: 'Português',
  en: 'English',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
};

export interface SpeechLanguage {
  tag: string;
  name: string;
}

const toSpeechLanguage = (tag: string): SpeechLanguage => ({
  tag,
  name: NATIVE_NAMES[tag.split('-')[0].toLowerCase()] ?? tag,
});

// The recognizer needs to be told the language. The choice is English or the person's other language: the app's
// language when it is not English, otherwise the first non-English language of the phone. None: English only.
export function speechLanguages(appLanguage: string, deviceTags: string[]): SpeechLanguage[] {
  const isEnglish = (tag: string) => tag.toLowerCase().startsWith('en');
  const other = !isEnglish(appLanguage) ? appLanguage : deviceTags.find((tag) => !isEnglish(tag));
  return other ? [toSpeechLanguage(other), toSpeechLanguage(ENGLISH)] : [toSpeechLanguage(ENGLISH)];
}
