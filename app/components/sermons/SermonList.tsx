import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput, Platform } from 'react-native';
import { Sermon } from '../../types/sermon';
import { IconSearch } from '../Icons';
import { SermonCard } from './SermonCard';
import { SermonSkeleton } from './SermonSkeleton';
import { sermonDateParts } from '../../services/sermonService';
import { colors, fonts, radius, eyebrow } from '../../theme/tokens';

interface SermonListProps {
    sermons: Sermon[];
    onSelectSermon: (sermon: Sermon) => void;
    isLoading?: boolean;
}

type Filter = 'All' | 'This month' | 'In progress';
const FILTERS: Filter[] = ['All', 'This month', 'In progress'];

const parseMinutes = (duration: string) => {
    const [m, s] = duration.split(':').map((n) => parseInt(n, 10));
    return (isNaN(m) ? 0 : m) + (isNaN(s) ? 0 : s / 60);
};

export const SermonList: React.FC<SermonListProps> = ({ sermons, onSelectSermon, isLoading }) => {
    const [query, setQuery] = React.useState('');
    const [filter, setFilter] = React.useState<Filter>('All');

    const filtered = React.useMemo(() => {
        const q = query.trim().toLowerCase();
        const now = new Date();
        return sermons.filter((sermon) => {
            if (filter === 'In progress' && !(sermon.status === 'processing' || sermon.status === 'pending' || sermon.status === 'failed')) return false;
            if (filter === 'This month') {
                const d = sermon.createdAt ? new Date(sermon.createdAt) : new Date(sermon.date);
                if (d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear()) return false;
            }
            if (!q) return true;
            const haystack = `${sermon.title} ${sermon.summary || ''} ${sermon.transcription || ''}`.toLowerCase();
            return haystack.includes(q);
        });
    }, [sermons, query, filter]);

    // Group by month, keeping the API's order (newest first).
    const groups = React.useMemo(() => {
        const out: { key: string; items: Sermon[] }[] = [];
        filtered.forEach((s) => {
            const key = sermonDateParts(s).monthKey || 'Earlier';
            const last = out[out.length - 1];
            if (last && last.key === key) last.items.push(s);
            else out.push({ key, items: [s] });
        });
        return out;
    }, [filtered]);

    const totalHours = Math.round(sermons.reduce((acc, s) => acc + parseMinutes(s.duration), 0) / 60);

    return (
        <View style={styles.viewContainer}>
            <Text style={styles.title} accessibilityRole="header">Sermons</Text>
            <Text style={styles.subtitle}>
                {sermons.length} {sermons.length === 1 ? 'message' : 'messages'}
                {totalHours > 0 ? ` · ${totalHours} ${totalHours === 1 ? 'hour' : 'hours'} of teaching` : ''}
            </Text>

            <View style={styles.search}>
                <IconSearch size={18} color={colors.faint} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search words, topics or verses"
                    placeholderTextColor={colors.faint}
                    value={query}
                    onChangeText={setQuery}
                    autoCapitalize="none"
                    autoCorrect={false}
                    accessibilityLabel="Search sermons"
                />
            </View>

            <View style={styles.filters}>
                {FILTERS.map((f) => {
                    const on = f === filter;
                    return (
                        <TouchableOpacity
                            key={f}
                            onPress={() => setFilter(f)}
                            style={[styles.filter, on && styles.filterOn]}
                            accessibilityRole="button"
                            accessibilityState={{ selected: on }}
                        >
                            <Text style={[styles.filterText, on && styles.filterTextOn]}>{f}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            <ScrollView style={styles.list} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
                {isLoading && sermons.length === 0 ? (
                    <>
                        <SermonSkeleton />
                        <SermonSkeleton />
                        <SermonSkeleton />
                    </>
                ) : groups.length === 0 ? (
                    <View style={styles.empty}>
                        <Text style={styles.emptyText}>
                            {query || filter !== 'All' ? 'Nothing matches that.' : 'No sermons yet.'}
                        </Text>
                        <Text style={styles.emptySub}>
                            {query || filter !== 'All' ? 'Try another word, or switch the filter to All.' : 'Tap the record button at your next service.'}
                        </Text>
                    </View>
                ) : (
                    groups.map((g) => (
                        <View key={g.key}>
                            <Text style={[eyebrow, styles.groupLabel]}>{g.key.toUpperCase()}</Text>
                            {g.items.map((sermon) => (
                                <SermonCard key={sermon.id} sermon={sermon} onPress={() => onSelectSermon(sermon)} />
                            ))}
                        </View>
                    ))
                )}
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    viewContainer: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 24,
        backgroundColor: colors.bg,
    },
    title: { fontFamily: fonts.serif, fontSize: 38, lineHeight: 40, color: colors.text },
    subtitle: { marginTop: 4, fontSize: 13, color: colors.muted, fontFamily: fonts.sans },
    search: {
        marginTop: 18, height: 48, borderRadius: radius.md, backgroundColor: colors.surface,
        flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14,
    },
    searchInput: {
        flex: 1, height: 48, color: colors.text, fontSize: 15, fontFamily: fonts.sans,
        ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
    },
    filters: { marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    filter: {
        height: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: colors.line,
        justifyContent: 'center',
    },
    filterOn: { backgroundColor: colors.paper, borderColor: colors.paper },
    filterText: { fontSize: 13, fontWeight: '500', color: colors.textSoft, fontFamily: fonts.sans },
    filterTextOn: { color: colors.onPaper },
    list: { flex: 1, marginTop: 8 },
    listContent: { paddingBottom: 120 },
    groupLabel: { marginTop: 18, marginBottom: 2 },
    empty: { marginTop: 80, alignItems: 'center', paddingHorizontal: 24 },
    emptyText: { fontFamily: fonts.serif, fontSize: 22, color: colors.text, textAlign: 'center' },
    emptySub: { marginTop: 6, fontSize: 14, color: colors.muted, textAlign: 'center', fontFamily: fonts.sans },
});
