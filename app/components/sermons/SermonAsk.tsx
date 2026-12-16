import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { BibleReferenceHandler } from '../bible/BibleReferenceHandler';
import { askSermon, SermonQA } from '../../services/sermonService';
import { colors, fonts, radius, eyebrow } from '../../theme/tokens';

const SUGGESTIONS = [
    'What was the main message?',
    'Which verses were used, and why?',
    'How can I apply this this week?',
];

const MAX_LENGTH = 500;

interface SermonAskProps {
    sermonId: string;
    /** False while the sermon is still transcribing (or failed): nothing to ask about yet. */
    hasTranscript: boolean;
    /** Kept by the parent so the thread survives switching tabs. */
    thread: SermonQA[];
    onThreadChange: (thread: SermonQA[]) => void;
    onReferencePress: (reference: string) => void;
}

/** Ask questions about one sermon; answers come from its transcript only. */
export const SermonAsk: React.FC<SermonAskProps> = ({ sermonId, hasTranscript, thread, onThreadChange, onReferencePress }) => {
    const [question, setQuestion] = useState('');
    const [pending, setPending] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const ask = async (text: string) => {
        const q = text.trim();
        if (!q || pending) return;
        setError(null);
        setPending(q);
        setQuestion('');
        try {
            const answer = await askSermon(sermonId, q, thread);
            onThreadChange([...thread, { question: q, answer }]);
        } catch (e: any) {
            setError(e?.message || 'Could not get an answer right now. Please try again.');
            setQuestion(q); // give the question back so it can be sent again
        } finally {
            setPending(null);
        }
    };

    if (!hasTranscript) {
        return (
            <Text style={styles.muted}>
                You can ask about this sermon once its transcript is ready.
            </Text>
        );
    }

    const canSend = question.trim().length > 0 && !pending;

    return (
        <View>
            <Text style={styles.intro}>
                Ask anything about this sermon. Answers come only from what was preached.
            </Text>

            <View style={styles.inputRow}>
                <TextInput
                    style={styles.input}
                    value={question}
                    onChangeText={(t) => { setQuestion(t); if (error) setError(null); }}
                    placeholder="Ask a question…"
                    placeholderTextColor={colors.faint}
                    maxLength={MAX_LENGTH}
                    multiline
                    editable={!pending}
                    returnKeyType="send"
                    blurOnSubmit
                    onSubmitEditing={() => ask(question)}
                    accessibilityLabel="Question about this sermon"
                />
                <TouchableOpacity
                    style={[styles.send, !canSend && styles.sendDisabled]}
                    onPress={() => ask(question)}
                    disabled={!canSend}
                    accessibilityRole="button"
                    accessibilityLabel="Ask"
                >
                    <Text style={styles.sendText}>Ask</Text>
                </TouchableOpacity>
            </View>

            {!!error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}

            {thread.length === 0 && !pending && (
                <View style={styles.suggestions}>
                    {SUGGESTIONS.map((s) => (
                        <TouchableOpacity key={s} style={styles.chip} onPress={() => ask(s)} accessibilityRole="button">
                            <Text style={styles.chipText}>{s}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}

            {/* Newest first, right under the box. */}
            {!!pending && (
                <View style={styles.qa}>
                    <Text style={styles.question}>{pending}</Text>
                    <View style={styles.thinking}>
                        <ActivityIndicator size="small" color={colors.accent} />
                        <Text style={styles.muted}>Reading the sermon…</Text>
                    </View>
                </View>
            )}
            {[...thread].reverse().map((qa, i) => (
                <View key={thread.length - i} style={styles.qa}>
                    <Text style={styles.question}>{qa.question}</Text>
                    <View style={styles.answer}>
                        <BibleReferenceHandler text={qa.answer} onReferencePress={onReferencePress} />
                    </View>
                </View>
            ))}

            {thread.length > 0 && (
                <Text style={[eyebrow, styles.footnote]}>AI ANSWERS CAN BE WRONG — CHECK THE TRANSCRIPT</Text>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    intro: { color: colors.muted, fontSize: 15, lineHeight: 22, fontFamily: fonts.sans, marginBottom: 14 },
    muted: { color: colors.muted, fontSize: 15, lineHeight: 22, fontFamily: fonts.sans },
    inputRow: {
        flexDirection: 'row', alignItems: 'flex-end', gap: 8,
        backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line,
        padding: 6, paddingLeft: 14,
    },
    input: {
        flex: 1, minHeight: 40, maxHeight: 120, color: colors.text, fontSize: 16, fontFamily: fonts.sans,
        paddingVertical: 10,
        ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
    },
    send: {
        height: 40, paddingHorizontal: 18, borderRadius: 20, backgroundColor: colors.paper,
        alignItems: 'center', justifyContent: 'center',
    },
    sendDisabled: { opacity: 0.4 },
    sendText: { color: colors.onPaper, fontSize: 15, fontWeight: '600', fontFamily: fonts.sans },
    error: { color: colors.danger, fontSize: 14, lineHeight: 20, marginTop: 10, fontFamily: fonts.sans },
    suggestions: { marginTop: 16, gap: 8 },
    chip: {
        alignSelf: 'flex-start', borderRadius: 18, borderWidth: 1, borderColor: colors.line,
        paddingVertical: 9, paddingHorizontal: 14,
    },
    chipText: { color: colors.textSoft, fontSize: 14, fontFamily: fonts.sans },
    qa: { marginTop: 22 },
    question: { color: colors.text, fontSize: 19, lineHeight: 25, fontFamily: fonts.serif, marginBottom: 10 },
    answer: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16 },
    thinking: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    footnote: { marginTop: 18, textAlign: 'center' },
});
