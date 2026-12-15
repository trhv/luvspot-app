import type { ReactNode } from 'react';
import { Pressable, Text, View, type PressableProps } from 'react-native';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'md' | 'lg' | 'sm';

interface ButtonProps extends Omit<PressableProps, 'children'> {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  fullWidth?: boolean;
  className?: string;
}

const CONTAINER_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-terracotta active:bg-terracotta-dark',
  secondary: 'bg-sage active:bg-sage-dark',
  outline: 'bg-surface border border-sand active:bg-surface-soft',
  ghost: 'bg-transparent active:bg-surface-soft',
  danger: 'bg-danger-soft border border-danger/20 active:opacity-80',
};

const TEXT_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'text-white',
  secondary: 'text-white',
  outline: 'text-charcoal',
  ghost: 'text-terracotta',
  danger: 'text-danger',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-2.5 rounded-xl',
  md: 'px-5 py-3.5 rounded-2xl',
  lg: 'px-6 py-4 rounded-2xl',
};

const TEXT_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
};

export function Button({
  label,
  variant = 'primary',
  size = 'md',
  icon,
  fullWidth = true,
  disabled,
  className = '',
  ...rest
}: ButtonProps) {
  return (
    <Pressable
      disabled={disabled}
      className={`flex-row items-center justify-center gap-2 ${
        fullWidth ? 'w-full' : 'self-start'
      } ${SIZE_CLASSES[size]} ${CONTAINER_VARIANTS[variant]} ${
        disabled ? 'opacity-50' : ''
      } ${className}`}
      {...rest}
    >
      {icon ? <View>{icon}</View> : null}
      <Text
        className={`font-semibold ${TEXT_SIZE_CLASSES[size]} ${TEXT_VARIANTS[variant]}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
