import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';

import { ProfileEditContainer } from '../containers/ProfileEditContainer';

export function ProfileEditScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background px-4 pt-4">
      <ScreenHeader title="Editar perfil" />
      <ProfileEditContainer />
    </SafeAreaView>
  );
}
