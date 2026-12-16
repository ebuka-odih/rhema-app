import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { useRecording } from '../../context/RecordingContext';
import { colors, fonts } from '../../theme/tokens';

interface GlobalRecordingBarProps {
    onPress: () => void;
}

export const GlobalRecordingBar: React.FC<GlobalRecordingBarProps> = ({ onPress }) => {
    const { isRecording, duration } = useRecording();
    const pulseAnim = useRef(new Animated.Value(0.6)).current;

    useEffect(() => {
        if (isRecording) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, {
                        toValue: 1,
                        duration: 800,
                        useNativeDriver: true,
                    }),
                    Animated.timing(pulseAnim, {
                        toValue: 0.6,
                        duration: 800,
                        useNativeDriver: true,
                    }),
                ])
            ).start();
        } else {
            pulseAnim.setValue(0.6);
        }
    }, [isRecording]);

    if (!isRecording) return null;

    const formatTime = (secs: number) => {
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    return (
        <TouchableOpacity
            activeOpacity={0.9}
            onPress={onPress}
            style={styles.container}
            accessibilityRole="button"
            accessibilityLabel="Recording in progress. Open live recording"
        >
            <View style={styles.leftSection}>
                <Animated.View style={[styles.dot, { opacity: pulseAnim }]} />
                <Text style={styles.label}>Recording sermon</Text>
            </View>
            <View style={styles.rightSection}>
                <Text style={styles.timer}>{formatTime(duration)}</Text>
                <Text style={styles.open}>Open</Text>
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.accentGlowInner,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        minHeight: 48,
        marginHorizontal: 16,
        marginBottom: 8,
        borderRadius: 24,
    },
    leftSection: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    dot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: colors.accent,
    },
    label: {
        color: colors.text,
        fontSize: 14,
        fontWeight: '600',
        fontFamily: fonts.sans,
    },
    rightSection: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    timer: {
        color: colors.text,
        fontSize: 15,
        fontFamily: fonts.serif,
        fontVariant: ['tabular-nums'],
    },
    open: {
        color: colors.accent,
        fontSize: 13,
        fontWeight: '600',
        fontFamily: fonts.sans,
    },
});
