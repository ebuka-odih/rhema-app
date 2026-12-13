import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { IconArrowLeft, IconMic } from '../Icons';
import { colors, fonts } from '../../theme/tokens';

interface AuthHeaderProps {
    onBack: () => void;
}

export const AuthHeader: React.FC<AuthHeaderProps> = ({ onBack }) => (
    <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton} accessibilityLabel="Back" accessibilityRole="button">
            <IconArrowLeft size={18} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.brand}>
            <View style={styles.mark}>
                <IconMic size={14} color={colors.accent} />
            </View>
            <Text style={styles.wordmark}>Rhema</Text>
        </View>
    </View>
);

const styles = StyleSheet.create({
    header: {
        paddingHorizontal: 24,
        paddingTop: 20,
        paddingBottom: 8,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.surface,
        justifyContent: 'center',
        alignItems: 'center',
    },
    brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    mark: {
        width: 28,
        height: 28,
        borderRadius: 14,
        borderWidth: 1.5,
        borderColor: colors.accent,
        alignItems: 'center',
        justifyContent: 'center',
    },
    wordmark: { fontFamily: fonts.serif, fontSize: 22, color: colors.text },
});
