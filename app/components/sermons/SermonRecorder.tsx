import React from 'react';
import {
    View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { IconArrowLeft, IconMic, IconTrash, IconCheck, IconEdit } from '../Icons';
import { AudioVisualizer } from './AudioVisualizer';
import { TabNavigator } from './TabNavigator';
import { BibleReferenceHandler } from '../bible/BibleReferenceHandler';
import { BibleVerseModal } from '../bible/BibleVerseModal';
import { SermonTab } from '../../types/sermon';
import { parseReference } from '../../services/sermonService';
import { colors, fonts, radius, eyebrow } from '../../theme/tokens';

interface SermonRecorderProps {
    isRecording: boolean;
    duration: number;
    levels: number[];
    isNewRecording: boolean;
    isProcessing: boolean;
    transcription: string | null;
    summary: string | null;
    error: string | null;
    sermonTitle: string;
    activeTab: SermonTab;
    maxDuration: number;
    isPro: boolean;
    formatTime: (secs: number) => string;
    onStartRecording: () => void;
    onStopRecording: () => void;
    onReset: () => void;
    onProcess: () => void;
    onSaveAndFinish: () => void;
    onTitleChange: (title: string) => void;
    onTabChange: (tab: SermonTab) => void;
    onBack: () => void;
    onNavigateToBible?: (book: string, chapter: number, verse?: number) => void;
}

export const SermonRecorder: React.FC<SermonRecorderProps> = ({
    isRecording,
    duration,
    levels,
    isNewRecording,
    isProcessing,
    transcription,
    summary,
    error,
    sermonTitle,
    activeTab,
    maxDuration,
    isPro,
    formatTime,
    onStartRecording,
    onStopRecording,
    onReset,
    onProcess,
    onSaveAndFinish,
    onTitleChange,
    onTabChange,
    onBack,
    onNavigateToBible,
}) => {
    const isOverLimit = duration >= maxDuration;
    const [selectedVerse, setSelectedVerse] = React.useState<string | null>(null);
    const hasResults = !!(transcription || summary);
    const isReview = !isRecording && !isNewRecording && !hasResults;
    const reviewTab: SermonTab = activeTab === 'SCRIPTURES' ? 'SUMMARY' : activeTab;

    const handleReadFull = () => {
        if (!selectedVerse || !onNavigateToBible) return;
        const ref = parseReference(selectedVerse);
        if (ref) {
            onNavigateToBible(ref.book, ref.chapter, ref.verse);
            setSelectedVerse(null);
        }
    };

    // Auto-stop if over limit
    React.useEffect(() => {
        if (isRecording && duration >= maxDuration) {
            onStopRecording();
        }
    }, [duration, isRecording, maxDuration, onStopRecording]);

    const status = isRecording ? 'LIVE' : hasResults ? 'READY' : isReview ? 'STOPPED' : 'NEW';

    return (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.viewContainer}>
            <View style={styles.header}>
                <TouchableOpacity onPress={onBack} style={styles.iconBtn} accessibilityLabel={isRecording ? 'Minimise recording' : 'Back to sermons'}>
                    <IconArrowLeft size={18} color={colors.text} />
                </TouchableOpacity>
                <View style={[styles.pill, isRecording && styles.pillLive]}>
                    <View style={[styles.pillDot, { backgroundColor: isRecording ? colors.accent : colors.muted }]} />
                    <Text style={styles.pillText}>{status}</Text>
                </View>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView style={styles.flex} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                {!hasResults && (
                    <View style={styles.stage}>
                        <Text style={styles.stageLabel}>
                            {isRecording ? 'Recording the sermon' : isReview ? 'Recording finished' : 'Ready when the preaching starts'}
                        </Text>
                        <Text style={[styles.timer, isOverLimit && { color: colors.accent }]} accessibilityLabel={`Duration ${formatTime(duration)}`}>
                            {formatTime(duration)}
                        </Text>
                        {isOverLimit && (
                            <Text style={styles.limit}>Max {maxDuration / 60} min reached on the {isPro ? 'Pro' : 'Free'} plan</Text>
                        )}

                        <View style={styles.visualizer}>
                            {isRecording ? (
                                <AudioVisualizer levels={levels} />
                            ) : (
                                <View style={styles.flatline} />
                            )}
                        </View>

                        <Text style={styles.hint}>
                            {isRecording
                                ? 'Keep your phone near the speaker. Your transcript, summary and scriptures appear when you stop.'
                                : isReview
                                    ? 'Turn this recording into a transcript, summary and linked scriptures.'
                                    : `Up to ${Math.round(maxDuration / 60)} minutes per recording on your plan.`}
                        </Text>

                        <View style={styles.controls}>
                            {isNewRecording && !isRecording && (
                                <TouchableOpacity style={styles.bigBtn} onPress={onStartRecording} accessibilityRole="button" accessibilityLabel="Start recording">
                                    <IconMic size={34} color={colors.onAccent} />
                                </TouchableOpacity>
                            )}

                            {isRecording && (
                                <TouchableOpacity style={styles.bigBtn} onPress={onStopRecording} accessibilityRole="button" accessibilityLabel="Stop recording">
                                    <View style={styles.stopIcon} />
                                </TouchableOpacity>
                            )}

                            {isReview && (
                                <View style={styles.reviewRow}>
                                    <TouchableOpacity onPress={onReset} style={styles.discard} accessibilityRole="button" accessibilityLabel="Discard recording">
                                        <IconTrash size={20} color={colors.muted} />
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        onPress={onProcess}
                                        disabled={isProcessing}
                                        style={[styles.process, isProcessing && { opacity: 0.7 }]}
                                        accessibilityRole="button"
                                    >
                                        {isProcessing ? (
                                            <>
                                                <ActivityIndicator color={colors.onAccent} />
                                                <Text style={styles.processText}>Transcribing…</Text>
                                            </>
                                        ) : (
                                            <>
                                                <IconCheck size={18} color={colors.onAccent} />
                                                <Text style={styles.processText}>Get transcript</Text>
                                            </>
                                        )}
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                    </View>
                )}

                {error && (
                    <View style={styles.error}>
                        <Text style={styles.errorText}>{error}</Text>
                    </View>
                )}

                {hasResults && (
                    <View>
                        <Text style={[eyebrow, { color: colors.scripture }]}>TRANSCRIPT READY</Text>
                        <Text style={styles.resultsTitle}>Name this sermon</Text>

                        <View style={styles.titleInputRow}>
                            <TextInput
                                style={styles.titleInput}
                                value={sermonTitle}
                                onChangeText={onTitleChange}
                                placeholder="e.g. Faith That Waits"
                                placeholderTextColor={colors.faint}
                                accessibilityLabel="Sermon title"
                            />
                            <IconEdit size={18} color={colors.muted} />
                        </View>

                        <TabNavigator activeTab={reviewTab} onTabChange={onTabChange} tabs={['SUMMARY', 'TRANSCRIPTION']} />

                        <View style={styles.card}>
                            <BibleReferenceHandler
                                text={(reviewTab === 'SUMMARY' ? summary : transcription) || ''}
                                onReferencePress={setSelectedVerse}
                            />
                        </View>

                        <View style={styles.resultActions}>
                            <TouchableOpacity onPress={onReset} style={styles.discard} accessibilityRole="button" accessibilityLabel="Discard sermon">
                                <IconTrash size={20} color={colors.accent} />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={onSaveAndFinish} style={styles.save} accessibilityRole="button">
                                <IconCheck size={18} color={colors.onPaper} />
                                <Text style={styles.saveText}>Save sermon</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
            </ScrollView>

            <BibleVerseModal
                visible={!!selectedVerse}
                reference={selectedVerse || ''}
                onClose={() => setSelectedVerse(null)}
                onReadFull={handleReadFull}
            />
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    viewContainer: { flex: 1, paddingHorizontal: 20, paddingTop: 16, backgroundColor: colors.bg },
    flex: { flex: 1 },
    scroll: { paddingBottom: 120, flexGrow: 1 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    iconBtn: {
        width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface,
        alignItems: 'center', justifyContent: 'center',
    },
    pill: {
        height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: colors.surfaceRaised,
        flexDirection: 'row', alignItems: 'center', gap: 8,
    },
    pillLive: { backgroundColor: colors.accentGlowInner },
    pillDot: { width: 8, height: 8, borderRadius: 4 },
    pillText: { fontSize: 12, fontWeight: '600', letterSpacing: 0.8, color: colors.text, fontFamily: fonts.sans },

    stage: { alignItems: 'center', paddingTop: 20 },
    stageLabel: { fontSize: 13, color: colors.muted, fontFamily: fonts.sans },
    timer: {
        marginTop: 6, fontFamily: fonts.serif, fontSize: 72, lineHeight: 78, color: colors.text,
        fontVariant: ['tabular-nums'],
    },
    limit: { marginTop: 4, fontSize: 13, color: colors.accent, fontWeight: '600', fontFamily: fonts.sans },
    visualizer: { marginTop: 18, height: 120, alignSelf: 'stretch', justifyContent: 'center', alignItems: 'center' },
    flatline: { height: 2, alignSelf: 'stretch', marginHorizontal: 24, backgroundColor: colors.line, borderRadius: 1 },
    hint: {
        marginTop: 18, fontSize: 14, lineHeight: 21, color: colors.muted, textAlign: 'center',
        paddingHorizontal: 12, fontFamily: fonts.sans,
    },
    controls: { marginTop: 32, alignItems: 'center' },
    bigBtn: {
        width: 96, height: 96, borderRadius: 48, backgroundColor: colors.accent,
        alignItems: 'center', justifyContent: 'center', borderWidth: 10, borderColor: colors.accentGlowInner,
    },
    stopIcon: { width: 26, height: 26, borderRadius: 6, backgroundColor: colors.onAccent },
    reviewRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    discard: {
        width: 56, height: 56, borderRadius: 28, backgroundColor: colors.surface,
        alignItems: 'center', justifyContent: 'center',
    },
    process: {
        height: 56, paddingHorizontal: 24, borderRadius: 28, backgroundColor: colors.accent,
        flexDirection: 'row', alignItems: 'center', gap: 10,
    },
    processText: { color: colors.onAccent, fontSize: 16, fontWeight: '600', fontFamily: fonts.sans },

    error: {
        marginTop: 20, borderRadius: radius.md, borderWidth: 1, borderColor: colors.accent,
        backgroundColor: colors.accentGlowOuter, padding: 14,
    },
    errorText: { color: colors.text, fontSize: 14, textAlign: 'center', fontFamily: fonts.sans },

    resultsTitle: { marginTop: 6, fontFamily: fonts.serif, fontSize: 34, lineHeight: 38, color: colors.text },
    titleInputRow: {
        marginTop: 14, marginBottom: 20, height: 52, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line,
        backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10,
    },
    titleInput: {
        flex: 1, height: 52, color: colors.text, fontSize: 16, fontFamily: fonts.sans,
        ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
    },
    card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 18 },
    resultActions: { marginTop: 20, flexDirection: 'row', alignItems: 'center', gap: 12 },
    save: {
        flex: 1, height: 56, borderRadius: 28, backgroundColor: colors.paper,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    },
    saveText: { color: colors.onPaper, fontSize: 16, fontWeight: '600', fontFamily: fonts.sans },
});
