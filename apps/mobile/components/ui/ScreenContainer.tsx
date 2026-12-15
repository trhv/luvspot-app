import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

interface ScreenContainerProps {
  children: ReactNode;
  scrollable?: boolean;
  edges?: Edge[];
  className?: string;
  contentClassName?: string;
}

export function ScreenContainer({
  children,
  scrollable = true,
  edges = ['top', 'left', 'right'],
  className = '',
  contentClassName = '',
}: ScreenContainerProps) {
  return (
    <SafeAreaView edges={edges} className={`flex-1 bg-cream ${className}`}>
      {scrollable ? (
        <ScrollView
          className="flex-1"
          contentContainerClassName={`px-5 pb-10 pt-3 ${contentClassName}`}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View className={`flex-1 px-5 pb-6 pt-3 ${contentClassName}`}>
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}
