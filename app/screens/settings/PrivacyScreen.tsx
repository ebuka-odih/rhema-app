import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert, ActivityIndicator } from 'react-native';
import { IconShield, IconLock } from '../../components/Icons';
import { useSession, authService } from '../../services/auth';
import { SettingsHeader } from '../../components/settings/SettingsHeader';
import { colors } from '../../theme/tokens';

const PrivacyScreen: React.FC<{
    onBack: () => void;
    onToS?: () => void;
    onPrivacy?: () => void;
}> = ({ onBack, onToS, onPrivacy }) => {
    const { data: session } = useSession();
    const user = session?.user;

    const [settings, setSettings] = React.useState({
        publicProfile: user?.settings?.publicProfile ?? true,
        shareActivity: user?.settings?.shareActivity ?? false,
        aiPersonalization: user?.settings?.aiPersonalization ?? true,
    });
    const [loading, setLoading] = React.useState(false);

    const toggle = async (key: keyof typeof settings) => {
        const newSettings = { ...settings, [key]: !settings[key] };
        setSettings(newSettings);

        // Auto-save on toggle
        setLoading(true);
        try {
            await authService.updateUser({
                settings: { ...user?.settings, ...newSettings }
            });
        } catch (error) {
            console.error("Failed to update privacy setting:", error);
            Alert.alert("Error", "Failed to update setting. Please try again.");
            // Revert local state if update fails
            setSettings(settings);
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteAccount = () => {
        Alert.alert(
            'Delete Account',
            'This will permanently delete your account and all associated data. This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        setLoading(true);
                        const { error } = await authService.deleteAccount();
                        setLoading(false);

                        if (error) {
                            Alert.alert('Error', error.message || 'Failed to delete account.');
                            return;
                        }

                        Alert.alert('Account Deleted', 'Your account has been permanently removed.');
                    }
                }
            ]
        );
    };

    return (
        <View style={styles.container}>
            <SettingsHeader
                title="Privacy"
                onBack={onBack}
                right={(
                    <>
                        <View style={{ width: 40 }}>
                            {loading && <ActivityIndicator size="small" color={colors.accent} />}
                        </View>
                    </>
                )}
            />

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <Text style={styles.sectionHeader}>External Services</Text>
                <View style={styles.card}>
                    <View style={styles.item}>
                        <View style={styles.itemLeft}>
                            <View>
                                <Text style={styles.itemText}>Personalized Experience</Text>
                                <Text style={styles.itemSubtext}>Use AI to suggest relevant scriptures</Text>
                            </View>
                        </View>
                        <Switch
                            trackColor={{ false: colors.line, true: colors.accent }}
                            thumbColor={colors.text}
                            // react-native-web paints the 'on' knob teal unless told otherwise.
                            {...({ activeThumbColor: colors.text } as object)}
                            onValueChange={() => toggle('aiPersonalization')}
                            value={settings.aiPersonalization}
                        />
                    </View>
                </View>

                <Text style={styles.sectionHeader}>Account Data</Text>
                <View style={styles.card}>
                    <TouchableOpacity style={styles.item}>
                        <Text style={styles.itemText}>Export My Data</Text>
                    </TouchableOpacity>
                    <View style={styles.divider} />
                    <TouchableOpacity style={styles.item} onPress={handleDeleteAccount}>
                        <Text style={[styles.itemText, { color: colors.accent }]}>Delete Account</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.footer}>
                    <TouchableOpacity onPress={onPrivacy}>
                        <Text style={styles.linkText}>Privacy Policy</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={onToS}>
                        <Text style={styles.linkText}>Terms of Service</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.bg,
    },
    content: {
        padding: 24,
    },
    sectionHeader: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.faint,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 12,
        marginLeft: 4,
    },
    card: {
        backgroundColor: colors.surface,
        borderRadius: 20,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.lineSoft,
        marginBottom: 24,
    },
    item: {
        padding: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    itemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        flex: 1,
    },
    itemText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
    },
    itemSubtext: {
        fontSize: 12,
        color: colors.faint,
        marginTop: 2,
        maxWidth: '85%',
    },
    divider: {
        height: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        marginLeft: 20,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 24,
        marginTop: 20,
        paddingBottom: 40,
    },
    linkText: {
        color: colors.faint,
        fontSize: 14,
        fontWeight: '500',
    },
});

export default PrivacyScreen;
