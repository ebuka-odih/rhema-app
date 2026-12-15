import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useAppFlow } from './hooks/useAppFlow';
import { useMagicLink } from './hooks/useMagicLink';

// Screens
import WelcomeScreen from './screens/WelcomeScreen';
import AuthScreen from './screens/AuthScreen';
import OnboardingScreen from './screens/OnboardingScreen';
import * as Notifications from 'expo-notifications';
import { notificationService } from './services/notificationService';
import { RecordingProvider } from './context/RecordingContext';
import { MainTabs } from './components/navigation/MainTabs';
import { colors } from './theme/tokens';
import { SubscriptionProvider } from './context/SubscriptionContext';

const AppContent: React.FC = () => {
    // Navigation State
    const {
        appState,
        setAppState,
        hasCheckedOnboarding,
        completeOnboarding,
        handleAuthenticated,
        session,
        isPending,
    } = useAppFlow();
    // Opening the emailed sign-in link signs the user in.
    const magic = useMagicLink(appState === 'MAIN', handleAuthenticated);
    React.useEffect(() => {
        if (magic.error) setAppState('AUTH_LOGIN');
    }, [magic.error]);
    const [homeSignal, setHomeSignal] = useState(0);

    const hasTriggeredSync = useRef(false);

    useEffect(() => {
        const setupNotifications = async () => {
            console.log('setupNotifications: Starting...');
            try {
                await notificationService.registerForPushNotificationsAsync();
                console.log('setupNotifications: Registered');

                if (!hasTriggeredSync.current) {
                    hasTriggeredSync.current = true;
                }
            } catch (err) {
                console.error('setupNotifications error:', err);
                Alert.alert('❌ Setup Error', err.message);
            }
        };

        if (!isPending) {
            setupNotifications();
        }

        const subscription = Notifications.addNotificationResponseReceivedListener(response => {
            const data = response.notification.request.content.data;
            if (data?.screen === 'HOME') {
                setHomeSignal(Date.now());
            }
        });

        return () => subscription.remove();
    }, [session, isPending]);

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
                                onTermsPress={() => Alert.alert('Legal', 'Terms and Privacy policies are available in the More section.')}
                            />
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

                        {appState === 'MAIN' && <MainTabs homeSignal={homeSignal} />}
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
