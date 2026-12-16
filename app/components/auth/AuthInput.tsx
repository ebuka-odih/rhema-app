import React from 'react';
import { View, Text, TextInput, StyleSheet, TextInputProps, Platform } from 'react-native';
import { colors, eyebrow, fonts, radius } from '../../theme/tokens';

interface AuthInputProps extends TextInputProps {
    label: string;
}

export const AuthInput: React.FC<AuthInputProps> = ({ label, editable, ...props }) => (
    <View style={styles.inputGroup}>
        <Text style={[eyebrow, styles.label]}>{label.toUpperCase()}</Text>
        <TextInput
            style={[styles.input, editable === false && styles.inputLocked]}
            placeholderTextColor={colors.faint}
            accessibilityLabel={label}
            editable={editable}
            {...props}
        />
    </View>
);

const styles = StyleSheet.create({
    inputGroup: {
        marginBottom: 18,
    },
    label: {
        marginBottom: 8,
    },
    input: {
        height: 52,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.line,
        borderRadius: radius.md,
        paddingHorizontal: 16,
        fontSize: 15,
        color: colors.text,
        fontFamily: fonts.sans,
        ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
    },
    inputLocked: {
        color: colors.muted,
    },
});
