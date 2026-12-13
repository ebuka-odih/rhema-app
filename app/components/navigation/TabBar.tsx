import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { IconHome, IconList, IconBible, IconUser } from '../Icons';
import { Tab } from '../../types';
import { colors, fonts } from '../../theme/tokens';

interface TabBarProps {
    activeTab: Tab;
    onTabPress: (tab: Tab) => void;
    onRecordPress: () => void;
    isRecording?: boolean;
}

const tap = () => {
    if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
};

/**
 * Home · Sermons · [Record] · Bible · You
 * "You" covers both the profile (MORE) and the journey (JOURNEY) screens.
 */
export const TabBar: React.FC<TabBarProps> = ({ activeTab, onTabPress, onRecordPress, isRecording }) => {
    const insets = useSafeAreaInsets();
    const youActive = activeTab === Tab.MORE || activeTab === Tab.JOURNEY;

    const item = (tab: Tab, label: string, Icon: React.FC<{ size?: number; color?: string }>, active: boolean) => (
        <TouchableOpacity
            key={label}
            onPress={() => { tap(); onTabPress(tab); }}
            style={styles.item}
            activeOpacity={0.7}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={label}
        >
            <Icon size={22} color={active ? colors.text : colors.faint} />
            <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
        </TouchableOpacity>
    );

    return (
        <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 14) }]} accessibilityRole="tablist">
            {item(Tab.HOME, 'Home', IconHome, activeTab === Tab.HOME)}
            {item(Tab.RECORD, 'Sermons', IconList, activeTab === Tab.RECORD)}
            <View style={styles.item}>
                <TouchableOpacity
                    onPress={() => { tap(); onRecordPress(); }}
                    style={styles.record}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={isRecording ? 'Open live recording' : 'Record a sermon'}
                >
                    <View style={isRecording ? styles.recordSquare : styles.recordDot} />
                </TouchableOpacity>
            </View>
            {item(Tab.BIBLE, 'Bible', IconBible, activeTab === Tab.BIBLE)}
            {item(Tab.MORE, 'You', IconUser, youActive)}
        </View>
    );
};

const styles = StyleSheet.create({
    bar: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 10,
        paddingHorizontal: 12,
        backgroundColor: colors.bg,
        borderTopWidth: 1,
        borderTopColor: colors.lineSoft,
    },
    item: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        minHeight: 44,
    },
    label: {
        fontSize: 11,
        fontFamily: fonts.sans,
        color: colors.faint,
    },
    labelActive: {
        color: colors.text,
        fontWeight: '600',
    },
    record: {
        width: 56,
        height: 56,
        borderRadius: 28,
        marginTop: -18,
        backgroundColor: colors.accent,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 6,
        borderColor: colors.accentGlowInner,
    },
    recordDot: {
        width: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: colors.onAccent,
    },
    recordSquare: {
        width: 14,
        height: 14,
        borderRadius: 3,
        backgroundColor: colors.onAccent,
    },
});
