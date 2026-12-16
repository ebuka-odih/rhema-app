import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert, ActivityIndicator } from 'react-native';
import { IconBell, IconMessage, IconActivity } from '../../components/Icons';
import { useSession, authService } from '../../services/auth';
import { notificationService } from '../../services/notificationService';
import { cacheService } from '../../services/cacheService';
import { SettingsHeader } from '../../components/settings/SettingsHeader';
import { colors, fonts } from '../../theme/tokens';

interface NotificationToggleProps {
    icon: React.ReactNode;
    title: string;
    description: string;
    isEnabled: boolean;
    onToggle: () => void;
}

const NotificationToggle: React.FC<NotificationToggleProps> = ({ icon, title, description, isEnabled, onToggle }) => (
    <View style={styles.toggleItem}>
        <View style={styles.toggleLeft}>
            <View style={styles.iconContainer}>{icon}</View>
            <View style={styles.textContainer}>
                <Text style={styles.toggleTitle}>{title}</Text>
                <Text style={styles.toggleDescription}>{description}</Text>
            </View>
        </View>
        <Switch
            trackColor={{ false: colors.line, true: colors.accent }}
            thumbColor={isEnabled ? colors.text : colors.muted}
            // react-native-web paints the 'on' knob teal unless told otherwise.
            {...({ activeThumbColor: colors.text } as object)}
            ios_backgroundColor={colors.line}
            onValueChange={onToggle}
            value={isEnabled}
        />
    </View>
);

const NotificationSettingsScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { data: session } = useSession();
    const user = session?.user;

    const [settings, setSettings] = React.useState({
        dailyAffirmations: user?.settings?.dailyAffirmations ?? true,
        // Kept so saving doesn't wipe values set by older versions; no longer shown.
        prayerReminders: user?.settings?.prayerReminders ?? true,
        journalPrompts: user?.settings?.journalPrompts ?? false,
        appUpdates: user?.settings?.appUpdates ?? true,
        marketing: user?.settings?.marketing ?? false,
    });
    const [loading, setLoading] = React.useState(false);

    const toggle = (key: keyof typeof settings) => {
        setSettings(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const getLocalDateString = (date: Date = new Date()) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const handleSave = async () => {
        setLoading(true);
        const { data, error } = await authService.updateUser({ settings });
        setLoading(false);

        if (error) {
            Alert.alert('Error', error.message);
        } else {
            try {
                if (!settings.dailyAffirmations) {
                    await notificationService.clearAllDailyAffirmations();
                } else {
                    const cached = await cacheService.get<any>('daily_verse');
                    const today = getLocalDateString();
                    if (cached && cached.fetchDate === today && cached.reference && cached.text) {
                        await notificationService.scheduleDailyAffirmation(
                            7,
                            0,
                            `${cached.reference} ${cached.text}`,
                            cached.affirmation || "I walk in God's grace today."
                        );
                    }
                }
            } catch (notifErr) {
                console.error('Notification sync failed:', notifErr);
            }
            Alert.alert('Success', 'Preferences saved successfully');
        }
    };

    return (
        <View style={styles.container}>
            <SettingsHeader title="Notifications" onBack={onBack} />

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <Text style={styles.sectionHeader}>Daily Engagement</Text>
                <View style={styles.card}>
                    <NotificationToggle
                        icon={<IconBell size={20} color={colors.accent} />}
                        title="Daily Affirmations"
                        description="Receive your morning scripture and affirmation"
                        isEnabled={settings.dailyAffirmations}
                        onToggle={() => toggle('dailyAffirmations')}
                    />
                </View>

                <Text style={styles.sectionHeader}>System & Marketing</Text>
                <View style={styles.card}>
                    <NotificationToggle
                        icon={<IconMessage size={20} color={colors.accent} />}
                        title="App Updates"
                        description="Important news about features and fixes"
                        isEnabled={settings.appUpdates}
                        onToggle={() => toggle('appUpdates')}
                    />
                    <View style={styles.divider} />
                    <NotificationToggle
                        icon={<IconActivity size={20} color={colors.accent} />}
                        title="Marketing & Tips"
                        description="Personalized growth tips and offers"
                        isEnabled={settings.marketing}
                        onToggle={() => toggle('marketing')}
                    />
                </View>

                <TouchableOpacity
                    style={styles.saveButton}
                    onPress={handleSave}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color={colors.onPaper} />
                    ) : (
                        <Text style={styles.saveButtonText}>Save Preferences</Text>
                    )}
                </TouchableOpacity>

                <View style={{ height: 40 }} />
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
        padding: 20,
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
    toggleItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
    },
    toggleLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        gap: 16,
    },
    iconContainer: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: 'rgba(232, 80, 58, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    textContainer: {
        flex: 1,
        gap: 2,
    },
    toggleTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
    },
    toggleDescription: {
        fontSize: 12,
        color: colors.faint,
    },
    divider: {
        height: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        marginLeft: 68,
    },
    saveButton: {
        backgroundColor: colors.paper,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 12,
    },
    saveButtonText: {
        color: colors.onPaper,
        fontSize: 16,
        fontWeight: '600',
        fontFamily: fonts.sans,
    },
});

export default NotificationSettingsScreen;
