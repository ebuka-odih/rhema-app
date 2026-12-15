import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useAppFlow } from './hooks/useAppFlow';
import { useMagicLink } from './hooks/useMagicLink';

// Screens
import WelcomeScreen from './screens/WelcomeScreen';
import AuthScreen from './screens/AuthScreen';
import LegalScreen from './screens/LegalScreen';
import OnboardingScreen from './screens/OnboardingScreen';
import { SubscriptionProvider } from './context/SubscriptionContext';
import { RecordingProvider } from './context/RecordingContext';
import { MainTabs } from './components/navigation/MainTabs';
import { colors } from './theme/tokens';
const AppContent: React.FC = () => {
  // Navigation State
  const {
    appState,
    setAppState,
    hasCheckedOnboarding,
    completeOnboarding,
    handleAuthenticated,
    isPending,
  } = useAppFlow();
  // Opening the emailed sign-in link signs the user in.
  const magic = useMagicLink(appState === 'MAIN', handleAuthenticated);
  React.useEffect(() => {
      if (magic.error) setAppState('AUTH_LOGIN');
  }, [magic.error]);
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.appContainer}>
        {magic.verifying ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={styles.verifyingText}>Signing you in…</Text>
          </View>
        ) : isPending || !hasCheckedOnboarding ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" color={colors.accent} />
          </View>
        ) : (
          <>
            {appState === 'ONBOARDING' && (
              <OnboardingScreen
                onComplete={completeOnboarding}
                onSkip={completeOnboarding}
              />
            )}

            {appState === 'WELCOME' && (
              <WelcomeScreen
                onGetStarted={() => setAppState('AUTH_SIGNUP')}
                onLogin={() => setAppState('AUTH_LOGIN')}
                onTermsPress={() => setAppState('LEGAL')}
              />
            )}

            {appState === 'LEGAL' && (
              <LegalScreen onBack={() => setAppState('WELCOME')} />
            )}

            {(appState === 'AUTH_LOGIN' || appState === 'AUTH_SIGNUP') && (
              <AuthScreen
                key={magic.error ?? 'auth'}
                initialMode={appState === 'AUTH_LOGIN' ? 'login' : 'signup'}
                onAuthenticated={handleAuthenticated}
                initialError={magic.error}
                onBack={() => setAppState('WELCOME')}
              />
            )}

            {appState === 'MAIN' && <MainTabs />}
          </>
        )}
      </View>
    </SafeAreaView>
  );
};

const App: React.FC = () => {
  return (
    <SafeAreaProvider>
      <SubscriptionProvider>
        <RecordingProvider>
          <AppContent />
        </RecordingProvider>
      </SubscriptionProvider>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
    verifyingText: { color: colors.muted, fontSize: 15 },
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  appContainer: {
    flex: 1,
    backgroundColor: colors.bg,
    maxWidth: 440,
    alignSelf: 'center',
    width: '100%',
  },
});

export default App;
