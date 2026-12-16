import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Sermon } from '../../types/sermon';
import { IconChevronRight } from '../Icons';
import { extractReferences, sermonDateParts } from '../../services/sermonService';
import { colors, fonts } from '../../theme/tokens';

interface SermonCardProps {
    sermon: Sermon;
    onPress: () => void;
}

export const SermonCard: React.FC<SermonCardProps> = ({ sermon, onPress }) => {
    const d = sermonDateParts(sermon);
    const working = sermon.status === 'processing' || sermon.status === 'pending';
    const failed = sermon.status === 'failed';
    const refs = extractReferences(sermon);
    const refLine = refs.length > 2 ? `${refs.slice(0, 2).join(' · ')} · +${refs.length - 2}` : refs.join(' · ');

    return (
        <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.75} accessibilityRole="button">
            <View style={[styles.tile, working && styles.tileWorking]}>
                {working ? (
                    <View style={styles.spinner} />
                ) : (
                    <>
                        <Text style={styles.mon}>{d.mon}</Text>
                        <Text style={styles.day}>{d.day}</Text>
                    </>
                )}
            </View>
            <View style={styles.info}>
                <Text style={styles.title} numberOfLines={1}>{sermon.title}</Text>
                <Text style={styles.meta} numberOfLines={1}>{sermon.duration}</Text>
                {working && <Text style={styles.statusWorking}>Transcribing…</Text>}
                {failed && <Text style={styles.statusFailed}>Transcription failed · tap to retry</Text>}
                {!working && !failed && !!refLine && <Text style={styles.refs} numberOfLines={1}>{refLine}</Text>}
            </View>
            <IconChevronRight size={16} color={colors.faint} />
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12,
        borderBottomWidth: 1, borderBottomColor: colors.lineSoft,
    },
    tile: {
        width: 48, height: 48, borderRadius: 14, backgroundColor: colors.surface,
        alignItems: 'center', justifyContent: 'center',
    },
    tileWorking: { backgroundColor: colors.scriptureBg },
    spinner: {
        width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.scriptureTrack,
        borderTopColor: colors.scripture, borderRightColor: colors.scripture,
    },
    mon: { fontSize: 10, color: colors.faint, fontFamily: fonts.sans },
    day: { fontSize: 16, fontWeight: '600', color: colors.text, fontFamily: fonts.sans },
    info: { flex: 1, minWidth: 0 },
    title: { fontSize: 15, fontWeight: '500', color: colors.text, fontFamily: fonts.sans },
    meta: { marginTop: 3, fontSize: 12, color: colors.muted, fontFamily: fonts.sans },
    refs: { marginTop: 3, fontSize: 12, color: colors.scripture, fontFamily: fonts.sans },
    statusWorking: { marginTop: 3, fontSize: 12, color: colors.scripture, fontFamily: fonts.sans },
    statusFailed: { marginTop: 3, fontSize: 12, color: colors.accent, fontFamily: fonts.sans },
});
