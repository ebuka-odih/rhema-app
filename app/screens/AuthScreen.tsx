import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { AuthHeader } from '../components/auth/AuthHeader';
import { AuthInput } from '../components/auth/AuthInput';
import { SocialAuth } from '../components/auth/SocialAuth';
import { signIn, signUp } from '../services/auth';
import { Alert, ActivityIndicator, NativeModules } from 'react-native';
import { colors, fonts } from '../theme/tokens';

// GoogleSignin import removed to allow conditional loading
// import { GoogleSignin, statusCodes, isErrorWithCode } from '@react-native-google-signin/google-signin';

interface AuthScreenProps {
  initialMode: 'login' | 'signup';
  onAuthenticated: () => void;
  onBack: () => void;
}

const AuthScreen: React.FC<AuthScreenProps> = ({ initialMode, onAuthenticated, onBack }) => {
  const [mode, setMode] = useState<'login' | 'signup' | 'reset_password'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [isAppleAvailable, setIsAppleAvailable] = useState(false);
  const isIOS = Platform.OS === 'ios';

  const isGoogleAvailable = !isIOS && !!NativeModules.RNGoogleSignin;

  React.useEffect(() => {
    if (Platform.OS === 'web' || isIOS) return;

    if (!NativeModules.RNGoogleSignin) return;

    try {
      const GoogleSigninModule = require('@react-native-google-signin/google-signin');
      const GoogleSignin = GoogleSigninModule.GoogleSignin;

      if (GoogleSignin) {
        const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
          || '335759882370-olmomtjn2n2q97sujehp3rpknp6jlk2h.apps.googleusercontent.com';
        const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

        GoogleSignin.configure({
          webClientId,
          iosClientId,
          offlineAccess: true,
          forceCodeForRefreshToken: true,
        });
      }
    } catch (e) {
      // Completely silent in dev
    }
  }, [isIOS]);

  React.useEffect(() => {
    if (Platform.OS !== 'ios') return;
    AppleAuthentication.isAvailableAsync()
      .then(setIsAppleAvailable)
      .catch(() => setIsAppleAvailable(false));
  }, []);

  const handleSubmit = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (mode === 'signup' && !name) {
      Alert.alert('Error', 'Please enter your name');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await signUp.email({
          email,
          password,
          name,
        });

        if (error) {
          Alert.alert('Signup Error', error.message || 'Verification failed');
        } else {
          onAuthenticated();
        }
      } else {
        const { data, error } = await signIn.email({
          email,
          password,
        });

        if (error) {
          Alert.alert('Login Error', error.message || 'Invalid credentials');
        } else {
          onAuthenticated();
        }
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      Alert.alert('Forgot Password', 'Please enter your email address first so we know which account to reset.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await signIn.forgotPassword(email);
      if (error) {
        Alert.alert('Error', error.message || 'Failed to send reset email. Please try again later.');
      } else {
        Alert.alert(
          'Reset Code Sent',
          `A 6-digit reset code has been sent to ${email}. Please enter it on the next screen to reset your password.`,
          [{
            text: 'OK',
            onPress: () => setMode('reset_password')
          }]
        );
      }
    } catch (err: any) {
      Alert.alert('Error', 'An unexpected error occurred. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!resetCode || !password || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const { error } = await signIn.resetPassword({
        email,
        code: resetCode,
        password,
        password_confirmation: confirmPassword
      });

      if (error) {
        Alert.alert('Reset Error', error.message || 'Invalid or expired code');
      } else {
        Alert.alert(
          'Success',
          'Your password has been reset successfully. You can now log in with your new password.',
          [{ text: 'Great', onPress: () => setMode('login') }]
        );
      }
    } catch (err: any) {
      Alert.alert('Error', err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (isIOS) {
      Alert.alert('Google Sign-In', 'Google Sign-In is not available on iOS.');
      return;
    }

    if (!NativeModules.RNGoogleSignin) {
      Alert.alert(
        "Google Sign-In Preview",
        "Google login requires the native module which isn't available in this preview build.\n\nPlease use Email/Password to sign in."
      );
      return;
    }

    let GoogleSignin;
    let statusCodes: any;
    let isErrorWithCode: any;

    try {
      const GoogleSigninModule = require('@react-native-google-signin/google-signin');
      GoogleSignin = GoogleSigninModule.GoogleSignin;
      statusCodes = GoogleSigninModule.statusCodes;
      isErrorWithCode = GoogleSigninModule.isErrorWithCode;
    } catch (e) {
      Alert.alert(
        "Google Sign-In Error",
        "Failed to load the Google Sign-In module properly."
      );
      return;
    }

    try {
      if (Platform.OS === 'android') {
        await GoogleSignin.hasPlayServices();
      }
      const userInfo = await GoogleSignin.signIn();

      const tokens = await GoogleSignin.getTokens();
      const accessToken = tokens?.accessToken;

      if (accessToken) {
        setLoading(true);
        const { error } = await signIn.google(accessToken);

        if (error) {
          Alert.alert('Login Error', error.message || 'Failed to authenticate with backend');
        } else {
          onAuthenticated();
        }
      } else {
        throw new Error('No access token obtained from Google');
      }
    } catch (error: any) {
      if (isErrorWithCode && isErrorWithCode(error)) {
        switch (error.code) {
          case statusCodes.SIGN_IN_CANCELLED:
            // user cancelled the login flow
            break;
          case statusCodes.IN_PROGRESS:
            // operation (eg. sign in) already in progress
            break;
          case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
            Alert.alert('Error', 'Google Play Services not available or outdated.');
            break;
          default:
            Alert.alert('Error', error.message);
        }
      } else {
        Alert.alert('Error', error.message || 'An unexpected error occurred during Google Sign-In');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAppleLogin = async () => {
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      const identityToken = credential.identityToken;
      if (!identityToken) {
        throw new Error('No identity token returned from Apple');
      }

      const fullName = [credential.fullName?.givenName, credential.fullName?.familyName]
        .filter(Boolean)
        .join(' ')
        .trim();

      setLoading(true);
      const { error } = await signIn.apple({
        identityToken,
        fullName: fullName || undefined,
        email: credential.email || undefined,
      });

      if (error) {
        Alert.alert('Login Error', error.message || 'Failed to authenticate with Apple');
      } else {
        onAuthenticated();
      }
    } catch (err: any) {
      if (err?.code === 'ERR_CANCELED' || err?.code === 'ERR_REQUEST_CANCELED') return;
      Alert.alert('Apple Sign-In Error', err?.message || 'Unable to sign in with Apple');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AuthHeader onBack={onBack} />

        <View style={styles.titleContainer}>
          <Text style={styles.title}>
            {mode === 'login' && <>Welcome <Text style={styles.titleAccent}>back.</Text></>}
            {mode === 'signup' && <>Keep every <Text style={styles.titleAccent}>sermon.</Text></>}
            {mode === 'reset_password' && 'Reset password.'}
          </Text>
          <Text style={styles.subtitle}>
            {mode === 'login' && 'Sign in to see your sermons and transcripts.'}
            {mode === 'signup' && 'Create an account so your transcripts are saved and synced.'}
            {mode === 'reset_password' && 'Enter the 6-digit code sent to your email and your new password.'}
          </Text>
        </View>

        <View style={styles.form}>
          {mode !== 'reset_password' && (isGoogleAvailable || isAppleAvailable) && (
            <SocialAuth
              onGooglePress={handleGoogleLogin}
              onApplePress={handleAppleLogin}
              showGoogle={isGoogleAvailable}
              showApple={isAppleAvailable}
              dividerPosition="bottom"
              dividerText="or continue with email"
            />
          )}

          {mode === 'signup' && (
            <AuthInput
              label="Full Name"
              placeholder="Enter your name"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />
          )}

          <AuthInput
            label="Email"
            placeholder="Enter your email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={mode !== 'reset_password'}
          />

          {mode === 'reset_password' && (
            <AuthInput
              label="Reset Code"
              placeholder="Enter 6-digit code"
              value={resetCode}
              onChangeText={setResetCode}
              keyboardType="number-pad"
              maxLength={6}
            />
          )}

          <AuthInput
            label={mode === 'reset_password' ? "New Password" : "Password"}
            placeholder={mode === 'reset_password' ? "Set new password" : "Enter your password"}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
          />

          {mode === 'reset_password' && (
            <AuthInput
              label="Confirm New Password"
              placeholder="Repeat your new password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              autoCapitalize="none"
            />
          )}

          {mode === 'login' && (
            <TouchableOpacity
              style={styles.forgotPassword}
              onPress={handleForgotPassword}
            >
              <Text style={styles.forgotPasswordText}>Forgot password?</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={mode === 'reset_password' ? handleResetPassword : handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={colors.onPaper} />
            ) : (
              <Text style={styles.submitButtonText}>
                {mode === 'login' && 'Sign in'}
                {mode === 'signup' && 'Create account'}
                {mode === 'reset_password' && 'Update password'}
              </Text>
            )}
          </TouchableOpacity>

          <View style={styles.toggleContainer}>
            <Text style={styles.toggleText}>
              {mode === 'login' && "Don't have an account? "}
              {mode === 'signup' && "Already have an account? "}
              {mode === 'reset_password' && "Remembered your password? "}
            </Text>
            <TouchableOpacity onPress={() => {
              if (mode === 'reset_password') setMode('login');
              else setMode(mode === 'login' ? 'signup' : 'login');
            }}>
              <Text style={styles.toggleLink}>
                {mode === 'login' && 'Sign up'}
                {mode === 'signup' && 'Sign in'}
                {mode === 'reset_password' && 'Back to sign in'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  titleContainer: {
    paddingHorizontal: 24,
    marginTop: 20,
    marginBottom: 28,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 38,
    lineHeight: 42,
    color: colors.text,
    marginBottom: 10,
  },
  titleAccent: {
    fontFamily: fonts.serif,
    fontStyle: 'italic',
    color: colors.accent,
  },
  subtitle: {
    fontSize: 15,
    color: colors.muted,
    lineHeight: 22,
    fontFamily: fonts.sans,
  },
  form: {
    paddingHorizontal: 24,
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginTop: -6,
    marginBottom: 24,
    paddingVertical: 6,
  },
  forgotPasswordText: {
    fontSize: 14,
    color: colors.muted,
    fontFamily: fonts.sans,
  },
  submitButton: {
    height: 56,
    backgroundColor: colors.paper,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  submitButtonText: {
    color: colors.onPaper,
    fontSize: 16,
    fontWeight: '600',
    fontFamily: fonts.sans,
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleText: {
    fontSize: 14,
    color: colors.muted,
    fontFamily: fonts.sans,
  },
  toggleLink: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '600',
    textDecorationLine: 'underline',
    fontFamily: fonts.sans,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
});

export default AuthScreen;
