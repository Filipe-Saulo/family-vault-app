import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { useTutorialStore } from '@/store/tutorialStore';

import { CategoriesStack } from './categories-stack/CategoriesStack';
import { ChargesStack } from './charges-stack/ChargesStack';
import { HomeStack } from './home-stack/HomeStack';
import type { PrivateRoutes } from './privateRoutes';
import { ProfileStack } from './profile-stack/ProfileStack';
import { TransactionsStack } from './transactions-stack/TransactionsStack';

const Tab = createBottomTabNavigator<PrivateRoutes>();

export function PrivateTabs() {
  const { t } = useTranslation();
  const setTabsMounted = useTutorialStore((state) => state.setTabsMounted);

  // The tour points at elements inside the tabs, so it waits for them.
  useEffect(() => {
    setTabsMounted(true);
    return () => setTabsMounted(false);
  }, [setTabsMounted]);

  return (
    <Tab.Navigator screenOptions={{ headerShown: false }}>
      <Tab.Screen
        name="homeStack"
        component={HomeStack}
        options={{
          title: t('tabs.home'),
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="transactionsStack"
        component={TransactionsStack}
        options={{
          title: t('tabs.transactions'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="swap-horizontal-outline" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="chargesStack"
        component={ChargesStack}
        options={{
          title: t('tabs.bills'),
          tabBarIcon: ({ color, size }) => <Ionicons name="receipt-outline" color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="categoriesStack"
        component={CategoriesStack}
        options={{
          title: t('tabs.categories'),
          tabBarIcon: ({ color, size }) => <Ionicons name="pricetags-outline" color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="profileStack"
        component={ProfileStack}
        options={{
          title: t('tabs.profile'),
          tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
}
