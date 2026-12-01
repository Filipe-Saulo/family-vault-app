import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { type LanguagePreference, useLanguageStore } from '@/store/languageStore';

const OPTIONS: { value: LanguagePreference; labelKey: string }[] = [
  { value: 'system', labelKey: 'language.system' },
  { value: 'pt-BR', labelKey: 'language.pt' },
  { value: 'en', labelKey: 'language.en' },
];

export function LanguageToggle() {
  const { t } = useTranslation();
  const preference = useLanguageStore((state) => state.preference);
  const setPreference = useLanguageStore((state) => state.setPreference);

  return (
    <View className="gap-1.5">
      <Label>{t('language.label')}</Label>
      <View className="flex-row gap-2">
        {OPTIONS.map((option) => (
          <Button
            key={option.value}
            className="flex-1"
            variant={preference === option.value ? 'default' : 'outline'}
            accessibilityRole="button"
            accessibilityState={{ selected: preference === option.value }}
            onPress={() => setPreference(option.value)}>
            <Text>{t(option.labelKey)}</Text>
          </Button>
        ))}
      </View>
    </View>
  );
}
