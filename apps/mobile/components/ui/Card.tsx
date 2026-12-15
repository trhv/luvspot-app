import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

type CardVariant = 'default' | 'soft' | 'accent' | 'sage';

interface CardProps extends ViewProps {
  children: ReactNode;
  variant?: CardVariant;
  className?: string;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  default: 'bg-surface border border-sand',
  soft: 'bg-surface-soft border border-sand',
  accent: 'bg-terracotta-soft border border-terracotta/25',
  sage: 'bg-sage-soft border border-sage/30',
};

export function Card({
  children,
  variant = 'default',
  className = '',
  ...rest
}: CardProps) {
  return (
    <View
      className={`rounded-3xl p-5 ${VARIANT_CLASSES[variant]} ${className}`}
      {...rest}
    >
      {children}
    </View>
  );
}
