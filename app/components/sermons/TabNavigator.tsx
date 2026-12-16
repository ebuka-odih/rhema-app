import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SermonTab } from '../../types/sermon';
import { colors, fonts } from '../../theme/tokens';

interface TabNavigatorProps {
    activeTab: SermonTab;
    onTabChange: (tab: SermonTab) => void;
    /** Omit SCRIPTURES where there is nothing to list (e.g. the post-recording review). */
    tabs?: SermonTab[];
}

const LABELS: Record<SermonTab, string> = {
    SUMMARY: 'Summary',
    TRANSCRIPTION: 'Transcript',
    SCRIPTURES: 'Scriptures',
    ASK: 'Ask',
};

export const TabNavigator: React.FC<TabNavigatorProps> = ({ activeTab, onTabChange, tabs = ['SUMMARY', 'TRANSCRIPTION', 'SCRIPTURES', 'ASK'] }) => (
    <View style={styles.tabContainer} accessibilityRole="tablist">
        {tabs.map((t) => {
            const on = t === activeTab;
            return (
                <TouchableOpacity
                    key={t}
                    style={[styles.tab, on && styles.activeTab]}
                    onPress={() => onTabChange(t)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                >
                    <Text style={[styles.tabText, on && styles.activeTabText]}>{LABELS[t]}</Text>
                </TouchableOpacity>
            );
        })}
    </View>
);

const styles = StyleSheet.create({
    tabContainer: {
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderRadius: 16,
        padding: 4,
        gap: 4,
        marginBottom: 20,
    },
    tab: {
        flex: 1,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
    },
    activeTab: {
        backgroundColor: colors.paper,
    },
    tabText: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.muted,
        fontFamily: fonts.sans,
    },
    activeTabText: {
        color: colors.onPaper,
    },
});
