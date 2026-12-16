import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Share } from 'react-native';
import { Sermon, SermonTab } from '../../types/sermon';
import { IconArrowLeft, IconTrash, IconShare, IconBible, IconChevronRight } from '../Icons';
import { TabNavigator } from './TabNavigator';
import { SermonAsk } from './SermonAsk';
import { BibleReferenceHandler } from '../bible/BibleReferenceHandler';
import { BibleVerseModal } from '../bible/BibleVerseModal';
import {
    extractKeyPoints, extractOverview, extractReferences, parseReference, sermonDateParts, SermonQA,
} from '../../services/sermonService';
import { colors, fonts, radius, eyebrow } from '../../theme/tokens';

interface SermonDetailProps {
    sermon: Sermon;
    activeTab: SermonTab;
    onBack: () => void;
    onDelete: () => void;
    onTabChange: (tab: SermonTab) => void;
    onNavigateToBible?: (book: string, chapter: number, verse?: number) => void;
    onReprocess?: (id: string) => Promise<void>;
}

export const SermonDetail: React.FC<SermonDetailProps> = ({
    sermon,
    activeTab,
    onBack,
    onDelete,
    onTabChange,
    onNavigateToBible,
    onReprocess,
}) => {
    const [selectedVerse, setSelectedVerse] = React.useState<string | null>(null);
    const [isProcessingInternal, setIsProcessingInternal] = React.useState(false);
    // Ask thread for this sermon; kept here so it survives tab switches.
    const [askThread, setAskThread] = React.useState<SermonQA[]>([]);
    React.useEffect(() => setAskThread([]), [sermon.id]);

    const overview = extractOverview(sermon.summary);
    const points = extractKeyPoints(sermon.summary, 5);
    const refs = extractReferences(sermon);
    const date = sermonDateParts(sermon).long;
    const working = sermon.status === 'processing' || sermon.status === 'pending';

    const handleReadFull = () => {
        if (!selectedVerse || !onNavigateToBible) return;
        const ref = parseReference(selectedVerse);
        if (ref) {
            onNavigateToBible(ref.book, ref.chapter, ref.verse);
            setSelectedVerse(null);
        }
    };

    const handleRetryAnalysis = async () => {
        if (!onReprocess) return;
        setIsProcessingInternal(true);
        try {
            await onReprocess(sermon.id);
            Alert.alert('Analysis started', 'We are reprocessing your sermon. The results will appear shortly.');
        } catch (err) {
            Alert.alert('Error', 'Failed to start reprocessing. Please try again later.');
        } finally {
            setIsProcessingInternal(false);
        }
    };

    const handleShare = async () => {
        const parts = [sermon.title, date, '', sermon.summary || ''];
        if (refs.length) parts.push('', `Scriptures: ${refs.join(', ')}`);
        try {
            await Share.share({ title: sermon.title, message: parts.join('\n') });
        } catch {
            // user dismissed or sharing unavailable
        }
    };

    return (
        <View style={styles.viewContainer}>
            <View style={styles.header}>
                <TouchableOpacity onPress={onBack} style={styles.iconBtn} accessibilityLabel="Back to sermons">
                    <IconArrowLeft size={18} color={colors.text} />
                </TouchableOpacity>
                <View style={styles.headerActions}>
                    <TouchableOpacity onPress={handleShare} style={styles.iconBtn} accessibilityLabel="Share sermon notes">
                        <IconShare size={18} color={colors.text} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={onDelete} style={styles.iconBtn} accessibilityLabel="Delete sermon">
                        <IconTrash size={18} color={colors.accent} />
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView style={styles.flex} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <Text style={styles.meta}>{date} · {sermon.duration}</Text>
                <Text style={styles.title} accessibilityRole="header">{sermon.title}</Text>

                {working && (
                    <View style={styles.notice}>
                        <View style={styles.spinner} />
                        <Text style={styles.noticeText}>Transcribing this sermon. You can leave this screen — it will be ready shortly.</Text>
                    </View>
                )}

                {sermon.status === 'failed' && (
                    <View style={styles.failed}>
                        <Text style={styles.failedText}>Transcription failed for this recording.</Text>
                        <TouchableOpacity
                            style={styles.retry}
                            onPress={handleRetryAnalysis}
                            disabled={isProcessingInternal}
                            accessibilityRole="button"
                        >
                            <Text style={styles.retryText}>{isProcessingInternal ? 'Starting…' : 'Try again'}</Text>
                        </TouchableOpacity>
                    </View>
                )}

                <View style={{ marginTop: 20 }}>
                    <TabNavigator activeTab={activeTab} onTabChange={onTabChange} />
                </View>

                {activeTab === 'SUMMARY' && (
                    <View>
                        {!!overview && <Text style={styles.overview}>{overview}</Text>}

                        {points.length > 0 && (
                            <>
                                <Text style={[eyebrow, styles.section]}>KEY POINTS</Text>
                                <View style={{ gap: 8 }}>
                                    {points.map((p, i) => (
                                        <View key={i} style={styles.point}>
                                            <Text style={styles.pointNum}>{i + 1}</Text>
                                            <Text style={styles.pointText}>{p}</Text>
                                        </View>
                                    ))}
                                </View>
                            </>
                        )}

                        <Text style={[eyebrow, styles.section]}>FULL SUMMARY</Text>
                        <View style={styles.card}>
                            <BibleReferenceHandler
                                text={sermon.summary || 'No summary available yet.'}
                                onReferencePress={setSelectedVerse}
                            />
                        </View>
                    </View>
                )}

                {activeTab === 'TRANSCRIPTION' && (
                    <View style={styles.card}>
                        <BibleReferenceHandler
                            text={sermon.transcription || 'No transcript available yet.'}
                            onReferencePress={setSelectedVerse}
                        />
                    </View>
                )}

                {activeTab === 'SCRIPTURES' && (
                    refs.length === 0 ? (
                        <Text style={styles.overview}>No scripture references were found in this sermon.</Text>
                    ) : (
                        <View style={{ gap: 8 }}>
                            <Text style={[eyebrow, { marginBottom: 4 }]}>{refs.length} SCRIPTURES PREACHED</Text>
                            {refs.map((r) => (
                                <TouchableOpacity key={r} style={styles.ref} onPress={() => setSelectedVerse(r)} accessibilityRole="button">
                                    <IconBible size={18} color={colors.scripture} />
                                    <Text style={styles.refText}>{r}</Text>
                                    <IconChevronRight size={16} color={colors.faint} />
                                </TouchableOpacity>
                            ))}
                        </View>
                    )
                )}

                {activeTab === 'ASK' && (
                    <SermonAsk
                        sermonId={sermon.id}
                        hasTranscript={!!sermon.transcription?.trim() && sermon.status === 'completed'}
                        thread={askThread}
                        onThreadChange={setAskThread}
                        onReferencePress={setSelectedVerse}
                    />
                )}
            </ScrollView>

            <BibleVerseModal
                visible={!!selectedVerse}
                reference={selectedVerse || ''}
                onClose={() => setSelectedVerse(null)}
                onReadFull={handleReadFull}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    viewContainer: { flex: 1, paddingHorizontal: 20, paddingTop: 16, backgroundColor: colors.bg },
    flex: { flex: 1 },
    scroll: { paddingBottom: 120 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
    headerActions: { flexDirection: 'row', gap: 8 },
    iconBtn: {
        width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface,
        alignItems: 'center', justifyContent: 'center',
    },
    meta: { fontSize: 13, color: colors.muted, fontFamily: fonts.sans },
    title: { marginTop: 6, fontFamily: fonts.serif, fontSize: 40, lineHeight: 42, color: colors.text },
    notice: {
        marginTop: 18, flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: colors.scriptureBg, borderRadius: radius.lg, padding: 14,
    },
    spinner: {
        width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.scriptureTrack,
        borderTopColor: colors.scripture, borderRightColor: colors.scripture,
    },
    noticeText: { flex: 1, fontSize: 13, lineHeight: 19, color: colors.scriptureSoft, fontFamily: fonts.sans },
    failed: {
        marginTop: 18, borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.accent,
        padding: 18, alignItems: 'center', gap: 12,
    },
    failedText: { fontSize: 14, color: colors.textSoft, textAlign: 'center', fontFamily: fonts.sans },
    retry: { height: 44, paddingHorizontal: 20, borderRadius: 22, backgroundColor: colors.accent, justifyContent: 'center' },
    retryText: { color: colors.onAccent, fontSize: 14, fontWeight: '600', fontFamily: fonts.sans },
    overview: { fontSize: 15, lineHeight: 24, color: colors.textSoft, fontFamily: fonts.sans },
    section: { marginTop: 24, marginBottom: 10 },
    point: { backgroundColor: colors.surface, borderRadius: 18, padding: 16, flexDirection: 'row', gap: 12 },
    pointNum: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 24, color: colors.accent },
    pointText: { flex: 1, fontSize: 15, lineHeight: 21, fontWeight: '500', color: colors.text, fontFamily: fonts.sans },
    card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 18 },
    ref: {
        flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18,
        borderWidth: 1, borderColor: colors.line, paddingHorizontal: 16, minHeight: 56,
    },
    refText: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.scripture, fontFamily: fonts.sans },
});
