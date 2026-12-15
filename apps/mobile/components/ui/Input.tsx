import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { COLORS } from '@luvspot/shared';

interface InputProps extends TextInputProps {
  label?: string;
  helperText?: string;
  containerClassName?: string;
}

export function Input({
  label,
  helperText,
  containerClassName = '',
  className = '',
  ...rest
}: InputProps) {
  return (
    <View className={`gap-1.5 ${containerClassName}`}>
      {label ? (
        <Text className="text-sm font-medium text-charcoal">{label}</Text>
      ) : null}
      <TextInput
        placeholderTextColor={COLORS.charcoalSubtle}
        className={`rounded-2xl border border-sand bg-surface px-4 py-3.5 text-base text-charcoal ${className}`}
        {...rest}
      />
      {helperText ? (
        <Text className="text-xs text-charcoal-subtle">{helperText}</Text>
      ) : null}
    </View>
  );
}
