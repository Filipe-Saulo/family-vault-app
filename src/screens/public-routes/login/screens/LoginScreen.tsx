import { useNavigation } from '@react-navigation/native';
import { Image, KeyboardAvoidingView, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

import { LoginContainer } from '../containers/LoginContainer';

export function LoginScreen() {
  const navigation = useNavigation();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        className="flex-1"
        // Android draws edge-to-edge (SDK 57), so the window no longer shrinks for the keyboard: pad on both.
        behavior="padding">
        <ScrollView contentContainerClassName="grow justify-center px-6 py-8" keyboardShouldPersistTaps="handled">
          <Image
            source={require('../../../../../assets/logo.png')}
            className="mb-4 h-24 w-24 self-center"
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
          <Text variant="h1" className="mb-8">
            Family Vault
          </Text>

          <LoginContainer />

          <GoogleSignInButton />

          <Button variant="link" className="mt-2" onPress={() => navigation.navigate('forgotPassword' as never)}>
            <Text>Esqueci minha senha</Text>
          </Button>

          <Button variant="link" className="mt-2" onPress={() => navigation.navigate('register' as never)}>
            <Text>Não tem conta? Cadastre-se</Text>
          </Button>

          <Text className="mt-4 text-center text-xs text-muted-foreground">
            Este projeto roda num servidor gratuito, que desliga quando fica sem uso. Por isso o primeiro acesso pode
            levar alguns segundos e, se der erro, é só tentar de novo; depois disso, tudo funciona normalmente.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
