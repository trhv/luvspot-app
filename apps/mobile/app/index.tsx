import { Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LUVSPOT_APP_NAME } from '@luvspot/shared';

export default function Index() {
  return (
    <SafeAreaView className="flex-1 items-center justify-center">
      <Text className="text-lg font-semibold">{LUVSPOT_APP_NAME}</Text>
    </SafeAreaView>
  );
}
