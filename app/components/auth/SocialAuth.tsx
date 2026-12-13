import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { colors, fonts } from '../../theme/tokens';

interface SocialAuthProps {
    onGooglePress: () => void;
    onApplePress?: () => void;
    showGoogle?: boolean;
    showApple?: boolean;
    dividerPosition?: 'top' | 'bottom' | 'none';
    dividerText?: string;
}

export const SocialAuth: React.FC<SocialAuthProps> = ({
    onGooglePress,
    onApplePress,
    showGoogle = true,
    showApple = false,
    dividerPosition = 'top',
    dividerText = 'or continue with',
}) => {
    if (!showGoogle && !showApple) return null;

    const divider = (
        <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>{dividerText}</Text>
            <View style={styles.dividerLine} />
        </View>
    );

    return (
        <View style={styles.socialContainer}>
            {dividerPosition === 'top' && divider}

            <View style={styles.socialButtons}>
                {showApple && onApplePress && (
                    <AppleAuthentication.AppleAuthenticationButton
                        buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
                        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
                        cornerRadius={26}
                        style={styles.appleButton}
                        onPress={onApplePress}
                    />
                )}
                {showGoogle && (
                    <TouchableOpacity style={styles.socialButton} onPress={onGooglePress}>
                        <Text style={styles.socialButtonText}>Google</Text>
                    </TouchableOpacity>
                )}
            </View>

            {dividerPosition === 'bottom' && divider}
        </View>
    );
};

const styles = StyleSheet.create({
    socialContainer: {
        marginTop: 24,
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: colors.line,
    },
    dividerText: {
        fontSize: 13,
        color: colors.faint,
        fontFamily: fonts.sans,
        marginHorizontal: 16,
    },
    socialButtons: {
        flexDirection: 'column',
        gap: 12,
        marginBottom: 32,
    },
    appleButton: {
        flex: 1,
        height: 52,
        borderRadius: 26,
    },
    socialButton: {
        flex: 1,
        height: 52,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.line,
        borderRadius: 26,
        alignItems: 'center',
        justifyContent: 'center',
    },
    socialButtonText: {
        color: colors.text,
        fontSize: 15,
        fontWeight: '600',
        fontFamily: fonts.sans,
    },
});
