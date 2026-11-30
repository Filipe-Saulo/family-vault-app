import type { RouteProp } from '@react-navigation/native';
import { useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import type { ChargesStackRoutes } from '@/navigation/private-routes/charges-stack/chargesRoutes';

import { ChargePasswordContainer } from '../containers/ChargePasswordContainer';

export function ChargePasswordScreen() {
  const route = useRoute<RouteProp<ChargesStackRoutes, 'chargePassword'>>();

  return (
    <SafeAreaView className="flex-1 bg-background px-4 pt-4">
      <ScreenHeader title="Informar senha" />
      <ChargePasswordContainer failure={route.params.failure} />
    </SafeAreaView>
  );
}
