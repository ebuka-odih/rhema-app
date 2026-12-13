import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SettingsHeader } from '../../components/settings/SettingsHeader';
import { colors } from '../../theme/tokens';

const TermsOfServiceScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    return (
        <View style={styles.container}>
            <SettingsHeader title="Terms of Service" onBack={onBack} />

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <Text style={styles.lastUpdated}>Last Updated: January 2026</Text>

                <Text style={styles.sectionTitle}>1. Acceptance of Terms</Text>
                <Text style={styles.text}>
                    By accessing and using Rhema Daily, you agree to be bound by these Terms of Service.
                    If you do not agree to these terms, please do not use the application.
                </Text>

                <Text style={styles.sectionTitle}>2. Use of Service</Text>
                <Text style={styles.text}>
                    Rhema Daily provides spiritual content, sermon recording tools, and prayer community features.
                    You agree to use these services only for lawful purposes and in a way that does not infringe
                    the rights of others.
                </Text>

                <Text style={styles.sectionTitle}>3. User Accounts</Text>
                <Text style={styles.text}>
                    To access certain features, you must create an account. You are responsible for maintaining
                    the confidentiality of your account information and for all activities that occur under your account.
                </Text>

                <Text style={styles.sectionTitle}>4. Subscriptions and Payments</Text>
                <Text style={styles.text}>
                    Certain features require a Rhema Daily Pro subscription. Subscriptions are billed on a
                    recurring basis. You can cancel your subscription at any time through your app store settings.
                </Text>

                <Text style={styles.sectionTitle}>5. Intellectual Property</Text>
                <Text style={styles.text}>
                    All content provided on Rhema Daily, including text, graphics, logos, and audio, is the property
                    of E.E Collective or its content suppliers and is protected by intellectual property laws.
                </Text>

                <Text style={styles.sectionTitle}>6. Limitation of Liability</Text>
                <Text style={styles.text}>
                    E.E Collective shall not be liable for any direct, indirect, incidental, or consequential
                    damages resulting from the use or inability to use the service.
                </Text>

                <Text style={styles.sectionTitle}>7. Changes to Terms</Text>
                <Text style={styles.text}>
                    We reserve the right to modify these terms at any time. We will notify users of any
                    significant changes by posting the new terms on the app.
                </Text>

                <View style={styles.footer}>
                    <Text style={styles.footerText}>BUILT BY E.E COLLECTIVE</Text>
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
    lastUpdated: {
        fontSize: 13,
        color: colors.faint,
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.text,
        marginTop: 24,
        marginBottom: 12,
    },
    text: {
        fontSize: 15,
        lineHeight: 24,
        color: colors.muted,
        marginBottom: 16,
    },
    footer: {
        marginTop: 40,
        paddingBottom: 40,
        alignItems: 'center',
    },
    footerText: {
        fontSize: 12,
        color: colors.line,
        fontWeight: '600',
        letterSpacing: 1,
    },
});

export default TermsOfServiceScreen;
