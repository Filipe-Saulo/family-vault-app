import { Ionicons } from '@expo/vector-icons';
import { useColorScheme } from 'nativewind';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { NAV_THEME } from '@/lib/react-native-reusables/theme';
import { useGoogleLogin } from '@/services/account/google-login-service';
import { useAuthStore } from '@/store/authStore';

export function GoogleSignInButton() {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const setAuth = useAuthStore((state) => state.setAuth);
  const { mutate, isPending, error } = useGoogleLogin();

  const onPress = () => {
    mutate(undefined, {
      onSuccess: (data) => {
        if (data) setAuth({ token: data.token, refreshToken: data.refreshToken, userId: data.userId });
      },
    });
  };

  return (
    <View className="mt-4 gap-2">
      {error && <Text className="text-center text-sm text-error">{error.message}</Text>}
      <Button variant="outline" onPress={onPress} disabled={isPending}>
        <Ionicons name="logo-google" size={18} color={NAV_THEME[colorScheme ?? 'light'].colors.text} />
        <Text>{isPending ? t('login.signingIn') : t('login.google')}</Text>
      </Button>
    </View>
  );
}
