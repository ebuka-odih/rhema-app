import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Platform } from 'react-native';
import { IconMessage, IconShield } from '../../components/Icons';
import { authService, useSession } from '../../services/auth';
import { SettingsHeader } from '../../components/settings/SettingsHeader';
import { colors, eyebrow, fonts } from '../../theme/tokens';

/** How this account signs in (no passwords any more) and signing out everywhere. */
const SecurityScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { data: session } = useSession();
    const user = session?.user;
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const signOutEverywhere = async () => {
        setError(null);
        setLoading(true);
        try {
            await authService.logoutAll();
        } catch (e: any) {
            setError(e?.message || 'Could not sign out of other devices. Try again.');
            setLoading(false);
        }
    };

    const confirmSignOut = () => {
        const message = 'This signs you out on every phone and browser, including this one.';
        if (Platform.OS === 'web') {
            // Alert has no buttons on web.
            if (typeof window !== 'undefined' && window.confirm(message)) signOutEverywhere();
            return;
        }
        Alert.alert('Sign out everywhere?', message, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign out', style: 'destructive', onPress: signOutEverywhere },
        ]);
    };

    return (
        <View style={styles.container}>
            <SettingsHeader title="Sign-in & security" onBack={onBack} />

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <Text style={[eyebrow, styles.sectionHeader]}>HOW YOU SIGN IN</Text>
                <View style={styles.card}>
                    <View style={styles.item}>
                        <View style={styles.icon}><IconMessage size={18} color={colors.text} /></View>
                        <View style={styles.flex}>
                            <Text style={styles.itemText}>Email link</Text>
                            <Text style={styles.itemSubtext} numberOfLines={1}>{user?.email || 'No email on this account'}</Text>
                        </View>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.item}>
                        <View style={styles.icon}><IconShield size={18} color={colors.text} /></View>
                        <View style={styles.flex}>
                            <Text style={styles.itemText}>Sign in with Apple</Text>
                            <Text style={styles.itemSubtext}>
                                {user?.apple_id ? 'Connected' : 'Not connected — use it once on an iPhone to connect'}
                            </Text>
                        </View>
                    </View>
                </View>
                <Text style={styles.note}>
                    Rhema doesn't use passwords. Each sign-in link works once and expires after 15 minutes.
                </Text>

                <Text style={[eyebrow, styles.sectionHeader]}>SESSIONS</Text>
                {!!error && <Text style={styles.error}>{error}</Text>}
                <TouchableOpacity
                    style={[styles.dangerButton, loading && styles.dim]}
                    onPress={confirmSignOut}
                    disabled={loading}
                    accessibilityRole="button"
                >
                    {loading
                        ? <ActivityIndicator color={colors.accent} />
                        : <Text style={styles.dangerText}>Sign out of all devices</Text>}
                </TouchableOpacity>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.bg },
    content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 },
    flex: { flex: 1 },
    sectionHeader: { marginTop: 16, marginBottom: 10, marginLeft: 4 },
    card: { backgroundColor: colors.surface, borderRadius: 20, overflow: 'hidden' },
    item: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
    icon: {
        width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceRaised,
        alignItems: 'center', justifyContent: 'center',
    },
    itemText: { color: colors.text, fontSize: 16, fontWeight: '500', fontFamily: fonts.sans },
    itemSubtext: { color: colors.muted, fontSize: 13, marginTop: 2, fontFamily: fonts.sans },
    divider: { height: 1, backgroundColor: colors.lineSoft, marginLeft: 66 },
    note: { color: colors.faint, fontSize: 13, lineHeight: 19, marginTop: 10, marginHorizontal: 4, fontFamily: fonts.sans },
    error: { color: colors.danger, fontSize: 14, marginBottom: 10, marginLeft: 4, fontFamily: fonts.sans },
    dangerButton: {
        height: 56, borderRadius: 28, borderWidth: 1, borderColor: colors.line,
        alignItems: 'center', justifyContent: 'center',
    },
    dangerText: { color: colors.accent, fontSize: 16, fontWeight: '600', fontFamily: fonts.sans },
    dim: { opacity: 0.6 },
});

export default SecurityScreen;
