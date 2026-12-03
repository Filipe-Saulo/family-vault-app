import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { TourTarget } from '@/components/tour/TourTarget';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Text } from '@/components/ui/text';
import { logout } from '@/lib/session';
import type { ProfileStackRoutes } from '@/navigation/private-routes/profile-stack/profileRoutes';
import { useDeleteUser } from '@/services/user/delete-user-service';
import { useMe } from '@/services/user/get-me-service';
import { useAuthStore } from '@/store/authStore';
import { useTutorialStore } from '@/store/tutorialStore';

import { CurrencySelector } from '../components/CurrencySelector';
import { LanguageToggle } from '../components/LanguageToggle';
import { ThemeToggle } from '../components/ThemeToggle';

export function ProfileContainer() {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<ProfileStackRoutes>>();
  const userId = useAuthStore((state) => state.userId);
  const openTutorial = useTutorialStore((state) => state.openTutorial);
  const { data: me } = useMe();
  const { mutate: deleteUser, isPending: isDeleting, error: deleteError, reset: resetDelete } = useDeleteUser();

  const handleDeleteAccount = () => {
    if (!userId) return;
    deleteUser(userId, { onSuccess: () => logout() });
  };

  return (
    <View className="gap-4">
      {me ? (
        <View className="gap-1">
          <Text className="font-medium">{me.fullName}</Text>
          <Text variant="muted" className="text-xs">
            {me.email || me.phoneNumber}
          </Text>
        </View>
      ) : (
        <Text variant="muted" className="text-xs">
          {t('profile.accountId', { id: userId })}
        </Text>
      )}

      <Button variant="outline" onPress={() => navigation.navigate('profileEdit')}>
        <Text>{t('profile.edit')}</Text>
      </Button>

      <Button variant="outline" onPress={() => navigation.navigate('changePassword')}>
        <Text>{t('profile.changePassword')}</Text>
      </Button>

      <Button variant="outline" onPress={() => navigation.navigate('mcpTokens')}>
        <Text>{t('profile.mcpTokens')}</Text>
      </Button>

      <TourTarget id="profileTutorial">
        <Button variant="outline" onPress={openTutorial}>
          <Text>{t('profile.viewTutorial')}</Text>
        </Button>
      </TourTarget>

      <ThemeToggle />

      <LanguageToggle />

      <TourTarget id="profileCurrency">
        <CurrencySelector />
      </TourTarget>

      <ConfirmDialog
        trigger={
          <Button variant="destructive">
            <Text>{t('profile.deleteAccount')}</Text>
          </Button>
        }
        title={t('profile.deleteAccount')}
        description={t('profile.deleteAccountConfirm')}
        isConfirming={isDeleting}
        errorMessage={deleteError?.message}
        onOpen={resetDelete}
        onConfirm={handleDeleteAccount}
      />

      <Button onPress={() => logout()}>
        <Text>{t('profile.signOut')}</Text>
      </Button>
    </View>
  );
}
