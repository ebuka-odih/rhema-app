import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform,
  ScrollView, ActivityIndicator,
} from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { AuthHeader } from '../components/auth/AuthHeader';
import { AuthInput } from '../components/auth/AuthInput';
import { signIn } from '../services/auth';
import { colors, eyebrow, fonts, radius } from '../theme/tokens';

interface AuthScreenProps {
  /** Only changes the headline: both paths sign in or create the account. */
  initialMode: 'login' | 'signup';
  onAuthenticated: () => void;
  onBack: () => void;
  /** Shown on open, e.g. when an emailed link had expired. */
  initialError?: string | null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Passwordless sign-in: Sign in with Apple (iOS) or an emailed magic link.
 * The email holds a link that opens the app and a 6-digit code to type in
 * (for when the link is opened on another device, or on web).
 */
const AuthScreen: React.FC<AuthScreenProps> = ({ initialMode, onAuthenticated, onBack, initialError = null }) => {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState<'apple' | 'send' | 'verify' | null>(null);
  const [error, setError] = useState<string | null>(initialError);
  const [resendIn, setResendIn] = useState(0);
  const [isAppleAvailable, setIsAppleAvailable] = useState(false);
  const codeRef = useRef<TextInput>(null);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    AppleAuthentication.isAvailableAsync().then(setIsAppleAvailable).catch(() => setIsAppleAvailable(false));
  }, []);

  // Resend countdown.
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const handleApple = async () => {
    setError(null);
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
      if (!credential.identityToken) throw new Error('Apple did not return a sign-in token.');

      const fullName = [credential.fullName?.givenName, credential.fullName?.familyName]
        .filter(Boolean).join(' ').trim();

      setLoading('apple');
      const { error: err } = await signIn.apple({
        identityToken: credential.identityToken,
        fullName: fullName || undefined,
        email: credential.email || undefined,
      });
      if (err) setError(err.message || 'Could not sign in with Apple.');
      else onAuthenticated();
    } catch (err: any) {
      if (err?.code === 'ERR_CANCELED' || err?.code === 'ERR_REQUEST_CANCELED') return;
      setError(err?.message || 'Could not sign in with Apple.');
    } finally {
      setLoading(null);
    }
  };

  const sendLink = async () => {
    const value = email.trim();
    if (!EMAIL_RE.test(value)) {
      setError('Enter a valid email address.');
      return;
    }
    setError(null);
    setLoading('send');
    const { error: err, retryAfter } = await signIn.magicLink(value);
    setLoading(null);

    if (err && retryAfter === undefined) {
      setError(err.message);
      return;
    }
    // A cooldown means a link was sent moments ago — show the code step anyway.
    setResendIn(retryAfter ?? 60);
    setCode('');
    setStep('code');
    setTimeout(() => codeRef.current?.focus(), 300);
  };

  const verify = async (value = code) => {
    if (!/^\d{6}$/.test(value)) {
      setError('Enter the 6-digit code from the email.');
      return;
    }
    setError(null);
    setLoading('verify');
    const { error: err } = await signIn.verifyMagicLink({ email: email.trim(), code: value });
    setLoading(null);
    if (err) {
      setError(err.message);
      setCode('');
      return;
    }
    onAuthenticated();
  };

  const onCodeChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, 6);
    setCode(digits);
    if (digits.length === 6 && loading !== 'verify') verify(digits);
  };

  const back = () => {
    if (step === 'code') {
      setStep('email');
      setError(null);
      return;
    }
    onBack();
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AuthHeader onBack={back} />

        {step === 'email' ? (
          <View style={styles.body}>
            <Text style={styles.title} accessibilityRole="header">
              {initialMode === 'signup'
                ? <>Keep every <Text style={styles.titleAccent}>sermon.</Text></>
                : <>Welcome <Text style={styles.titleAccent}>back.</Text></>}
            </Text>
            <Text style={styles.subtitle}>
              Sign in with Apple, or get a sign-in link by email. No password needed.
            </Text>

            {isAppleAvailable && (
              <>
                <View style={[styles.appleWrap, loading === 'apple' && styles.dim]} pointerEvents={loading ? 'none' : 'auto'}>
                  <AppleAuthentication.AppleAuthenticationButton
                    buttonType={initialMode === 'signup'
                      ? AppleAuthentication.AppleAuthenticationButtonType.SIGN_UP
                      : AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
                    buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
                    cornerRadius={28}
                    style={styles.appleButton}
                    onPress={handleApple}
                  />
                </View>
                <View style={styles.divider}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>or use email</Text>
                  <View style={styles.dividerLine} />
                </View>
              </>
            )}

            <AuthInput
              label="Email"
              placeholder="you@example.com"
              value={email}
              onChangeText={(t) => { setEmail(t); if (error) setError(null); }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="send"
              onSubmitEditing={sendLink}
            />

            {!!error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}

            <TouchableOpacity
              style={[styles.primary, (loading === 'send' || !email.trim()) && styles.dim]}
              onPress={sendLink}
              disabled={loading !== null || !email.trim()}
              accessibilityRole="button"
            >
              {loading === 'send'
                ? <ActivityIndicator color={colors.onPaper} />
                : <Text style={styles.primaryText}>Email me a sign-in link</Text>}
            </TouchableOpacity>

            <Text style={styles.note}>
              New to Rhema? The same link creates your account.
            </Text>
          </View>
        ) : (
          <View style={styles.body}>
            <Text style={styles.title} accessibilityRole="header">
              Check your <Text style={styles.titleAccent}>email.</Text>
            </Text>
            <Text style={styles.subtitle}>
              We sent a sign-in link to <Text style={styles.emailStrong}>{email.trim()}</Text>.
              Open it on this phone, or enter the 6-digit code below.
            </Text>

            <Text style={[eyebrow, styles.codeLabel]}>6-DIGIT CODE</Text>
            <TextInput
              ref={codeRef}
              style={styles.codeInput}
              value={code}
              onChangeText={onCodeChange}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="••••••"
              placeholderTextColor={colors.ghostText}
              accessibilityLabel="6-digit code"
              editable={loading !== 'verify'}
            />

            {!!error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}

            <TouchableOpacity
              style={[styles.primary, (loading === 'verify' || code.length < 6) && styles.dim]}
              onPress={() => verify()}
              disabled={loading !== null || code.length < 6}
              accessibilityRole="button"
            >
              {loading === 'verify'
                ? <ActivityIndicator color={colors.onPaper} />
                : <Text style={styles.primaryText}>Sign in</Text>}
            </TouchableOpacity>

            <View style={styles.row}>
              <TouchableOpacity onPress={() => { setStep('email'); setError(null); }} accessibilityRole="button">
                <Text style={styles.link}>Use a different email</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={sendLink} disabled={resendIn > 0 || loading !== null} accessibilityRole="button">
                <Text style={[styles.link, resendIn > 0 && styles.linkDisabled]}>
                  {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend email'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: 40 },
  body: { paddingHorizontal: 24, marginTop: 20 },
  title: { fontFamily: fonts.serif, fontSize: 38, lineHeight: 42, color: colors.text, marginBottom: 10 },
  titleAccent: { fontFamily: fonts.serif, fontStyle: 'italic', color: colors.accent },
  subtitle: { fontSize: 15, lineHeight: 22, color: colors.muted, fontFamily: fonts.sans, marginBottom: 28 },
  emailStrong: { color: colors.text, fontWeight: '600' },
  appleWrap: { height: 56 },
  appleButton: { width: '100%', height: 56 },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 22 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.line },
  dividerText: { marginHorizontal: 14, fontSize: 13, color: colors.faint, fontFamily: fonts.sans },
  error: { color: colors.danger, fontSize: 14, lineHeight: 20, fontFamily: fonts.sans, marginTop: -6, marginBottom: 14 },
  primary: {
    height: 56, borderRadius: 28, backgroundColor: colors.paper,
    alignItems: 'center', justifyContent: 'center', marginTop: 4,
  },
  primaryText: { color: colors.onPaper, fontSize: 16, fontWeight: '600', fontFamily: fonts.sans },
  dim: { opacity: 0.5 },
  note: { marginTop: 18, textAlign: 'center', fontSize: 13, color: colors.faint, fontFamily: fonts.sans },
  codeLabel: { marginBottom: 8 },
  codeInput: {
    height: 64, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line,
    backgroundColor: colors.surface, color: colors.text, fontSize: 28, letterSpacing: 12,
    textAlign: 'center', fontFamily: fonts.sans, marginBottom: 18,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 },
  link: { color: colors.text, fontSize: 14, fontWeight: '500', textDecorationLine: 'underline', fontFamily: fonts.sans },
  linkDisabled: { color: colors.faint, textDecorationLine: 'none' },
});

export default AuthScreen;
