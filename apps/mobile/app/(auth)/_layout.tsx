import { Stack } from 'expo-router';
import { COLORS } from '@luvspot/shared';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.cream },
      }}
    >
      <Stack.Screen name="login" />
      <Stack.Screen name="pairing" />
    </Stack>
  );
}
