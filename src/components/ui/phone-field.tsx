import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { COUNTRIES, DEFAULT_COUNTRY, countryCodeToFlagEmoji, type Country } from '@/lib/countries';
import { ChevronDown } from 'lucide-react-native';
import * as React from 'react';
import { FlatList, Pressable, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

interface PhoneFieldProps {
  value?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
}

function stripDialCode(value: string): string {
  return value.replace(/^\+\d+\s*/, '');
}

const BRAZIL_DIAL_CODE = '+55';
const BRAZIL_MAX_DIGITS = 11;

// A pasted "+55 11 98765-4321" or "011987654321" brings the country code or the trunk zero along:
// drop them before keeping the 11 national digits.
function toBrazilianNationalDigits(digits: string): string {
  let national = digits;
  if (national.length > BRAZIL_MAX_DIGITS && national.startsWith('55')) national = national.slice(2);
  if (national.length > BRAZIL_MAX_DIGITS && national.startsWith('0')) national = national.slice(1);
  return national.slice(0, BRAZIL_MAX_DIGITS);
}

// Display-only mask for Brazilian numbers: (11) 98765-4321 or (11) 3456-7890. The value sent to
// the form (and to the API) stays "+55 11987654321", digits only.
function formatBrazilianNumber(digits: string): string {
  if (!digits) return '';
  if (digits.length <= 2) return `(${digits}`;
  const areaCode = digits.slice(0, 2);
  const rest = digits.slice(2);
  if (rest.length <= 4) return `(${areaCode}) ${rest}`;
  const splitAt = rest.length === 9 ? 5 : 4;
  return `(${areaCode}) ${rest.slice(0, splitAt)}-${rest.slice(splitAt)}`;
}

function PhoneField({ value, onChange, onBlur, placeholder }: PhoneFieldProps) {
  const { t } = useTranslation();
  const [selectedCountry, setSelectedCountry] = React.useState<Country>(DEFAULT_COUNTRY);
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');

  const nationalNumber = stripDialCode(value ?? '');
  const isBrazil = selectedCountry.dialCode === BRAZIL_DIAL_CODE;
  const displayedNumber = isBrazil ? formatBrazilianNumber(nationalNumber) : nationalNumber;

  const handleChangeNumber = (text: string) => {
    let digits = text.replace(/\D/g, '');
    // Backspace over a mask character ("-", ")", " ") removes no digit: drop the last digit instead,
    // otherwise the mask would put the character right back and the field would look stuck.
    if (isBrazil && text.length < displayedNumber.length && digits === nationalNumber) {
      digits = digits.slice(0, -1);
    }
    if (isBrazil) digits = toBrazilianNationalDigits(digits);
    onChange(`${selectedCountry.dialCode} ${digits}`.trimEnd());
  };

  const handleSelectCountry = (country: Country) => {
    setSelectedCountry(country);
    setPickerOpen(false);
    setSearch('');
    const digits =
      country.dialCode === BRAZIL_DIAL_CODE ? toBrazilianNationalDigits(nationalNumber) : nationalNumber;
    onChange(`${country.dialCode} ${digits}`.trimEnd());
  };

  const countryName = React.useCallback((country: Country) => (country.code === 'BR' ? t('phone.brazil') : country.name), [t]);

  const filteredCountries = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return COUNTRIES;
    return COUNTRIES.filter(
      (country) => countryName(country).toLowerCase().includes(query) || country.dialCode.includes(query)
    );
  }, [search, countryName]);

  // The dialog's overlay centers its content with no defined width/height, so
  // percentage classNames can't resolve against anything - compute real pixel
  // values from the screen instead.
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const dialogWidth = Math.min(screenWidth * 0.92, 480);
  const dialogMaxHeight = screenHeight * 0.8;

  return (
    <>
      <View className="dark:bg-input/30 border-input bg-background flex h-10 flex-row items-center rounded-md border shadow-sm shadow-black/5 sm:h-9">
        <Pressable
          onPress={() => setPickerOpen(true)}
          className="border-input h-full flex-row items-center gap-1.5 border-r px-3">
          <Text className="text-base">{countryCodeToFlagEmoji(selectedCountry.code)}</Text>
          <Text className="text-foreground text-base">{selectedCountry.dialCode}</Text>
          <Icon as={ChevronDown} className="text-muted-foreground size-3.5" />
        </Pressable>
        <Input
          className="h-full flex-1 border-0 bg-transparent shadow-none"
          value={displayedNumber}
          onChangeText={handleChangeNumber}
          onBlur={onBlur}
          keyboardType="phone-pad"
          placeholder={placeholder ?? t('phone.placeholder')}
        />
      </View>

      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent style={{ width: dialogWidth, maxWidth: dialogWidth, maxHeight: dialogMaxHeight }}>
          <DialogTitle>{t('phone.selectCountry')}</DialogTitle>
          <Input
            value={search}
            onChangeText={setSearch}
            placeholder={t('phone.searchPlaceholder')}
            autoCapitalize="none"
          />
          <FlatList
            data={filteredCountries}
            keyExtractor={(country) => country.code}
            style={{ maxHeight: dialogMaxHeight - 160 }}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => handleSelectCountry(item)}
                className="active:bg-accent flex-row items-center gap-3 rounded-md px-2 py-2.5">
                <Text className="text-lg">{countryCodeToFlagEmoji(item.code)}</Text>
                <Text className="flex-1">{countryName(item)}</Text>
                <Text className="text-muted-foreground">{item.dialCode}</Text>
              </Pressable>
            )}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

export { PhoneField };
