import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  View,
} from 'react-native';
import { AlertCircle, Lock } from 'lucide-react-native';
import { COLORS, STRINGS, useAuth } from '@luvspot/shared';
import {
  BrandHeader,
  Button,
  Card,
  Input,
  ScreenContainer,
} from '@/components/ui';

type AuthMode = 'login' | 'register';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const { signIn, register, isConfigured, clearError } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isRegister = mode === 'register';

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setFormError(null);
    clearError();
  };

  const validate = (): string | null => {
    if (isRegister && displayName.trim().length < 2) {
      return STRINGS.auth.validationNameRequired;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      return STRINGS.auth.validationEmailInvalid;
    }
    if (password.length < 6) {
      return STRINGS.auth.validationPasswordShort;
    }
    return null;
  };

  const handleSubmit = async () => {
    setFormError(null);

    if (!isConfigured) {
      setFormError(STRINGS.auth.configMissingBody);
      return;
    }

    const validationError = validate();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register(displayName, email, password);
      } else {
        await signIn(email, password);
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'אירעה שגיאה בהתחברות.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-cream"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScreenContainer
        edges={['top', 'bottom', 'left', 'right']}
        contentClassName="flex-grow justify-center py-8"
      >
        <View className="mb-8 items-center">
          <BrandHeader centered showTagline />
        </View>

        {!isConfigured ? (
          <Card variant="accent" className="mb-4 gap-2">
            <View className="flex-row items-center gap-2">
              <AlertCircle size={18} color={COLORS.terracottaDark} />
              <Text className="text-sm font-bold text-terracotta-dark">
                {STRINGS.auth.configMissingTitle}
              </Text>
            </View>
            <Text className="text-xs leading-5 text-charcoal-muted">
              {STRINGS.auth.configMissingBody}
            </Text>
          </Card>
        ) : null}

        <Card className="gap-4">
          {/* Mode Switcher */}
          <View className="flex-row rounded-2xl border border-sand bg-surface-soft p-1">
            <Pressable
              onPress={() => switchMode('login')}
              disabled={submitting}
              className={`flex-1 items-center rounded-xl py-2.5 ${
                !isRegister ? 'bg-surface' : ''
              }`}
            >
              <Text
                className={`text-sm font-semibold ${
                  !isRegister ? 'text-terracotta' : 'text-charcoal-muted'
                }`}
              >
                {STRINGS.auth.signInButton}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => switchMode('register')}
              disabled={submitting}
              className={`flex-1 items-center rounded-xl py-2.5 ${
                isRegister ? 'bg-surface' : ''
              }`}
            >
              <Text
                className={`text-sm font-semibold ${
                  isRegister ? 'text-terracotta' : 'text-charcoal-muted'
                }`}
              >
                {STRINGS.auth.registerButton}
              </Text>
            </Pressable>
          </View>

          <View className="gap-1">
            <Text className="text-xl font-bold text-charcoal">
              {isRegister ? STRINGS.auth.registerTitle : STRINGS.auth.loginTitle}
            </Text>
            <Text className="text-sm leading-5 text-charcoal-muted">
              {isRegister
                ? STRINGS.auth.registerSubtitle
                : STRINGS.auth.loginSubtitle}
            </Text>
          </View>

          {isRegister ? (
            <Input
              label={STRINGS.auth.displayNameLabel}
              placeholder={STRINGS.auth.displayNamePlaceholder}
              autoCapitalize="words"
              editable={!submitting}
              value={displayName}
              onChangeText={(text) => {
                setDisplayName(text);
                if (formError) setFormError(null);
              }}
            />
          ) : null}

          <Input
            label={STRINGS.auth.emailLabel}
            placeholder={STRINGS.auth.emailPlaceholder}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            editable={!submitting}
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (formError) setFormError(null);
            }}
          />

          <Input
            label={STRINGS.auth.passwordLabel}
            placeholder={STRINGS.auth.passwordPlaceholder}
            secureTextEntry
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            editable={!submitting}
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (formError) setFormError(null);
            }}
            onSubmitEditing={() => void handleSubmit()}
          />

          {formError ? (
            <View className="flex-row items-center gap-2 rounded-2xl bg-danger-soft px-3.5 py-3">
              <AlertCircle size={16} color={COLORS.danger} />
              <Text className="flex-1 text-xs font-medium leading-4 text-danger">
                {formError}
              </Text>
            </View>
          ) : null}

          <View className="mt-1 gap-2.5">
            <Button
              label={
                isRegister
                  ? STRINGS.auth.registerButton
                  : STRINGS.auth.signInButton
              }
              size="lg"
              disabled={submitting || !isConfigured}
              icon={
                submitting ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : undefined
              }
              onPress={() => void handleSubmit()}
            />

            <Button
              label={
                isRegister
                  ? STRINGS.auth.switchToLogin
                  : STRINGS.auth.switchToRegister
              }
              variant="ghost"
              size="sm"
              disabled={submitting}
              onPress={() => switchMode(isRegister ? 'login' : 'register')}
            />
          </View>

          <View className="flex-row items-center justify-center gap-2 rounded-2xl bg-surface-soft px-3 py-2.5">
            <Lock size={14} color={COLORS.charcoalSubtle} />
            <Text className="text-xs text-charcoal-subtle">
              {STRINGS.auth.comingSoonHint}
            </Text>
          </View>
        </Card>
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}
