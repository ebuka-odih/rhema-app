import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors } from '../../theme/tokens';

interface AudioVisualizerProps {
    levels: number[];
}

/** Live waveform: newest levels in coral, older ones fade to the line colour. */
export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ levels }) => {
    const mid = (levels.length - 1) / 2;
    return (
        <View style={styles.container} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {levels.map((level, i) => {
                const normalized = Math.max(0, Math.min(1, (level + 60) / 60));
                const scale = 1 - (Math.abs(i - mid) / mid) * 0.4;
                const height = 4 + normalized * 110 * scale;
                return (
                    <View
                        key={i}
                        style={[styles.bar, {
                            height,
                            backgroundColor: i > levels.length * 0.7 ? colors.disabled : colors.accent,
                            opacity: 0.35 + normalized * 0.65,
                        }]}
                    />
                );
            })}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: 120,
        gap: 3,
    },
    bar: {
        width: 4,
        borderRadius: 2,
    },
});
