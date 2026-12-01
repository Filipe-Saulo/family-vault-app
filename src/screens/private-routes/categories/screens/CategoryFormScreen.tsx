import type { RouteProp } from '@react-navigation/native';
import { useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { ScreenHeader } from '@/components/ScreenHeader';
import type { CategoriesStackRoutes } from '@/navigation/private-routes/categories-stack/categoriesRoutes';

import { CategoryFormContainer } from '../containers/CategoryFormContainer';

export function CategoryFormScreen() {
  const { t } = useTranslation();
  const route = useRoute<RouteProp<CategoriesStackRoutes, 'categoryForm'>>();
  const category = route.params?.category;

  return (
    <SafeAreaView className="flex-1 bg-background px-4 pt-4">
      <ScreenHeader title={category ? t('categories.edit') : t('categories.new')} />
      <CategoryFormContainer category={category} />
    </SafeAreaView>
  );
}
