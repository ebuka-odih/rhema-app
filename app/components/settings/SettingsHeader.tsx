import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { IconArrowLeft } from '../Icons';
import { colors, fonts } from '../../theme/tokens';

interface SettingsHeaderProps {
    title: string;
    onBack: () => void;
    /** Optional action on the right of the back button (e.g. Save). */
    right?: React.ReactNode;
}

/** Back button row, then a large serif title — shared by every page under "You". */
export const SettingsHeader: React.FC<SettingsHeaderProps> = ({ title, onBack, right }) => (
    <View style={styles.wrap}>
        <View style={styles.row}>
            <TouchableOpacity onPress={onBack} style={styles.back} accessibilityLabel="Back" accessibilityRole="button">
                <IconArrowLeft size={18} color={colors.text} />
            </TouchableOpacity>
            {right ? <View>{right}</View> : null}
        </View>
        <Text style={styles.title} accessibilityRole="header">{title}</Text>
    </View>
);

const styles = StyleSheet.create({
    wrap: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, backgroundColor: colors.bg },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
    back: {
        width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface,
        alignItems: 'center', justifyContent: 'center',
    },
    title: { marginTop: 18, fontFamily: fonts.serif, fontSize: 34, lineHeight: 38, color: colors.text },
});
