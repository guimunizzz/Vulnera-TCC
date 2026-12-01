/**
 * app/login.tsx
 *
 * Único ponto de entrada do app — mobile não tem register (ADR-004: o
 * cadastro de empresa/usuário é fluxo do onboarding web). Depois do login,
 * barra a entrada de ADMIN/PENTESTER aqui mesmo: o mobile é exclusivo do
 * CLIENT, e deixar os outros dois papéis entrarem só pra ver telas vazias
 * (sem "meus projetos", sem findings visíveis pelas mesmas regras RN16/RN17)
 * seria pior do que recusar com uma mensagem clara.
 */

import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Stack, useRouter } from "expo-router";
import {
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useMutation } from "@tanstack/react-query";
import Animated, {
  Easing,
  cancelAnimation,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { authApi } from "../src/api/auth.api";
import { useAuthStore } from "../src/store/auth.store";
import { useApiError } from "../src/hooks/use-api-error";
import { haptics } from "../src/lib/haptics";
import { Button } from "../src/components/button";
import { LOGIN_CONFIRMATION_MS, LoginMark } from "../src/components/login-mark";
import { FONT_FAMILY, FONT_SIZE, RADIUS, SPACING } from "../src/theme/tokens";
import { useAppTheme } from "../src/theme/use-app-theme";
import { SoftPresence } from "../src/components/soft-presence";
import { MotionReveal, SOFT_MOTION, useWorkspaceMotionActive, useWorkspaceReducedMotion, WorkspaceAtmosphere, WorkspaceMotionProvider } from "../src/components/workspace-motion";
import type { AuthResponse } from "../src/types/auth.types";

type LoginFeedback = { kind: "success"; auth: AuthResponse } | { kind: "failure" };

/** Cursor com pulsação lenta; para fora da tela e respeita movimento reduzido. */
function BlinkingCursor() {
  const { colors } = useAppTheme();
  const active = useWorkspaceMotionActive();
  const opacity = useSharedValue(0.65);

  useEffect(() => {
    if (active) {
      opacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.45, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
    } else { cancelAnimation(opacity); opacity.value = 0.65; }
    return () => cancelAnimation(opacity);
  }, [active, opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return <Animated.View testID="login-cursor" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.cursor, { backgroundColor: colors.accent }, style]} />;
}

function FocusField({
  icon,
  children,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  children: (props: { onFocus: () => void; onBlur: () => void }) => ReactNode;
}) {
  const { colors } = useAppTheme();
  const focus = useSharedValue(0);
  const focused = useRef(false);
  const reduced = useWorkspaceReducedMotion();
  useEffect(() => {
    focus.value = withTiming(focused.current ? 1 : 0, { ...SOFT_MOTION, duration: reduced ? 0 : 180 });
    return () => cancelAnimation(focus);
  }, [focus, reduced]);
  const borderStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(focus.value, [0, 1], [colors.borderStrong, colors.accentInk]),
  }));
  const iconColorStyle = useAnimatedStyle(() => ({
    opacity: 0.6 + focus.value * 0.4,
  }));

  return (
    <Animated.View style={[styles.fieldWrap, { backgroundColor: colors.surface }, borderStyle]}>
      <Animated.View pointerEvents="none" style={iconColorStyle}>
        <Ionicons name={icon} size={18} color={colors.accentInk} />
      </Animated.View>
      {children({
        onFocus: () => {
          focused.current = true;
          focus.value = withTiming(1, { ...SOFT_MOTION, duration: reduced ? 0 : 180 });
        },
        onBlur: () => {
          focused.current = false;
          focus.value = withTiming(0, { ...SOFT_MOTION, duration: reduced ? 0 : 180 });
        },
      })}
    </Animated.View>
  );
}

export default function LoginScreen() {
  return <WorkspaceMotionProvider><LoginContent /></WorkspaceMotionProvider>;
}

function LoginContent() {
  const { colors } = useAppTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<LoginFeedback | null>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const setAuth = useAuthStore((s) => s.setAuth);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const getErrorMessage = useApiError();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const activeField = useRef<"email" | "password" | null>(null);
  const submitting = useRef(false);
  const reduced = useWorkspaceReducedMotion();

  const revealPasswordField = useCallback(() => {
    if (Platform.OS === "web") return;
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: !reduced });
    });
  }, [reduced]);

  useEffect(() => {
    if (Platform.OS === "web") return;
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    let timer: ReturnType<typeof setTimeout> | undefined;
    const showSub = Keyboard.addListener(showEvent, () => {
      setKeyboardOpen(true);
      if (activeField.current === "password") {
        // Espera o KeyboardAvoidingView aplicar o novo recuo antes de rolar até a senha/CTA.
        timer = setTimeout(revealPasswordField, 60);
      }
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardOpen(false);
    });
    return () => {
      if (timer) clearTimeout(timer);
      showSub.remove();
      hideSub.remove();
    };
  }, [revealPasswordField]);

  const loginMutation = useMutation({
    mutationFn: () => authApi.login({ email: email.trim(), password }),
    onMutate: () => { setError(null); setFeedback(null); },
    onSuccess: (auth) => {
      if (auth.user.role !== "CLIENT") {
        // Não persiste sessão de ADMIN/PENTESTER — mobile é exclusivo do CLIENT (ADR-004).
        clearAuth();
        setError("Este aplicativo é exclusivo para clientes. Administradores e pentesters usam o navegador.");
        setFeedback({ kind: "failure" });
        haptics.warning();
        return;
      }
      setError(null);
      setFeedback({ kind: "success", auth });
      haptics.success();
    },
    onError: (err: unknown) => {
      setError(getErrorMessage(err));
      setFeedback({ kind: "failure" });
      haptics.warning();
    },
    onSettled: () => { submitting.current = false; },
  });

  useEffect(() => {
    if (feedback?.kind !== "success") return;

    const completeLogin = () => {
      setAuth(feedback.auth);
      router.replace("/(tabs)/dashboard");
    };
    if (reduced) {
      completeLogin();
      return;
    }
    // Mantém a tela montada durante a confirmação da marca e cancela ao sair dela.
    const confirmation = setTimeout(completeLogin, LOGIN_CONFIRMATION_MS);
    return () => clearTimeout(confirmation);
  }, [feedback, reduced, router, setAuth]);

  const busy = loginMutation.isPending || feedback?.kind === "success";

  function submitLogin() {
    if (!email.trim() || !password || submitting.current || busy) return;
    // Enter repetido antes do próximo render também não duplica autenticação.
    submitting.current = true;
    haptics.tap();
    Keyboard.dismiss();
    loginMutation.mutate();
  }

  return (
    <View style={[styles.flex, { backgroundColor: colors.canvas }]}>
      <Stack.Screen options={{ animation: reduced ? "none" : "fade", animationDuration: 280 }} />
      <WorkspaceAtmosphere />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "web" ? undefined : "padding"}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[
            styles.container,
            keyboardOpen && styles.containerKeyboardOpen,
            {
              paddingTop: Math.max(insets.top, SPACING[6]),
              paddingBottom: Math.max(insets.bottom, SPACING[6]) + (keyboardOpen ? SPACING[5] : 0),
            },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
          showsVerticalScrollIndicator={false}
        >
          <MotionReveal layout style={styles.header}>
            <View style={styles.lockup}>
              <LoginMark feedback={feedback} />
              <View style={[styles.divider, { backgroundColor: colors.borderDefault }]} />
              <View>
                <View style={styles.wordRow}>
                  <Text style={[styles.wordmark, { color: colors.textPrimary }]}>VULNERA</Text>
                  <BlinkingCursor />
                </View>
                <Text style={[styles.security, { color: colors.textMuted }]}>SECURITY</Text>
              </View>
            </View>
          </MotionReveal>

          <MotionReveal layout delay={60} style={styles.form}>
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>E-mail</Text>
              <FocusField icon="mail-outline">
                {({ onFocus, onBlur }) => (
                  <TextInput
                    accessibilityLabel="E-mail"
                    style={[styles.input, { color: colors.textPrimary }]}
                    value={email}
                    editable={!busy}
                    onChangeText={setEmail}
                    onFocus={() => {
                      activeField.current = "email";
                      onFocus();
                    }}
                    onBlur={() => {
                      if (activeField.current === "email") activeField.current = null;
                      onBlur();
                    }}
                    placeholder="voce@empresa.com"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    textContentType="emailAddress"
                    autoComplete="email"
                    returnKeyType="next"
                    submitBehavior="submit"
                    onSubmitEditing={() => passwordInput.current?.focus()}
                  />
                )}
              </FocusField>
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Senha</Text>
              <FocusField icon="lock-closed-outline">
                {({ onFocus, onBlur }) => (
                  <TextInput
                    ref={passwordInput}
                    accessibilityLabel="Senha"
                    style={[styles.input, { color: colors.textPrimary }]}
                    value={password}
                    editable={!busy}
                    onChangeText={setPassword}
                    onFocus={() => {
                      activeField.current = "password";
                      onFocus();
                      if (keyboardOpen) revealPasswordField();
                    }}
                    onBlur={() => {
                      if (activeField.current === "password") activeField.current = null;
                      onBlur();
                    }}
                    placeholder="••••••••"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry
                    textContentType="password"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="current-password"
                    returnKeyType="go"
                    onSubmitEditing={submitLogin}
                  />
                )}
              </FocusField>
            </View>

            {error && (
              <SoftPresence style={[styles.errorBox, { backgroundColor: colors.dangerSurface }]}>
                <Ionicons name="alert-circle" size={16} color={colors.dangerInk} />
                <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.errorText, { color: colors.dangerInk }]}>{error}</Text>
              </SoftPresence>
            )}

            <Button
              onPress={submitLogin}
              disabled={!email.trim() || !password || busy}
              loading={loginMutation.isPending}
            >
              {feedback?.kind === "success" ? "Acesso confirmado" : loginMutation.isPending ? "Entrando…" : "Entrar"}
            </Button>
          </MotionReveal>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: SPACING[6],
    gap: SPACING[8],
  },
  containerKeyboardOpen: {
    justifyContent: "flex-start",
    gap: SPACING[5],
  },
  header: {
    alignItems: "center",
    gap: SPACING[3],
  },
  lockup: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING[4],
  },
  divider: {
    width: 1,
    height: 44,
  },
  wordRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 2,
  },
  wordmark: {
    fontSize: FONT_SIZE.xl,
    fontFamily: FONT_FAMILY.monoBold,
    letterSpacing: 1.5,
  },
  cursor: {
    width: 6,
    height: 18,
    marginLeft: 2,
  },
  security: {
    marginTop: 2,
    fontSize: 11,
    fontFamily: FONT_FAMILY.mono,
    letterSpacing: 3,
    textTransform: "uppercase",
  },
  form: {
    gap: SPACING[4],
  },
  field: {
    gap: SPACING[1],
  },
  label: {
    fontSize: FONT_SIZE.xs,
    fontFamily: FONT_FAMILY.medium,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  fieldWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING[2],
    minHeight: 52,
    borderWidth: 1.5,
    borderRadius: RADIUS.control,
    paddingHorizontal: SPACING[3],
    overflow: "hidden",
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    fontSize: FONT_SIZE.sm,
    fontFamily: FONT_FAMILY.regular,
    paddingVertical: SPACING[2],
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING[2],
    borderRadius: RADIUS.control,
    padding: SPACING[3],
  },
  errorText: {
    flex: 1,
    fontSize: FONT_SIZE.sm,
    fontFamily: FONT_FAMILY.regular,
  },
});
