import React, { useEffect, useRef, useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Animated,
    TextInput,
    ScrollView,
    Switch,
    Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requestRecordingPermissionsAsync } from 'expo-audio';
import { IconArrowLeft, IconArrowRight, IconMic, IconList, IconBible } from '../components/Icons';
import { colors, fonts, radius, eyebrow } from '../theme/tokens';

interface OnboardingScreenProps {
    onComplete: () => void;
    onSkip: () => void;
}

export const PREFERENCES_KEY = 'rhema.preferences';
export interface RhemaPreferences {
    church?: string;
    speaker?: string;
    translation?: string;
}

const TRANSLATIONS = ['KJV', 'NKJV', 'ESV', 'NIV', 'AMP'];
const WAVE = [14, 22, 38, 30, 56, 72, 48, 90, 64, 40, 82, 104, 76, 52, 96, 70, 44, 60, 88, 58, 34, 66, 92, 50, 28, 46, 62, 36, 24, 40, 20, 30, 16, 12];

const Dots: React.FC<{ index: number }> = ({ index }) => (
    <View style={styles.dots} accessibilityElementsHidden>
        {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
        ))}
    </View>
);

const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete, onSkip }) => {
    const insets = useSafeAreaInsets();
    const [step, setStep] = useState(0);
    const [church, setChurch] = useState('');
    const [speaker, setSpeaker] = useState('');
    const [translation, setTranslation] = useState('KJV');
    const [micAllowed, setMicAllowed] = useState(false);

    const fade = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        fade.setValue(0);
        Animated.timing(fade, { toValue: 1, duration: 450, useNativeDriver: true }).start();
    }, [step]);

    const toggleMic = async (next: boolean) => {
        if (!next) {
            setMicAllowed(false);
            return;
        }
        try {
            const status = await requestRecordingPermissionsAsync();
            setMicAllowed(!!status.granted);
        } catch {
            setMicAllowed(false);
        }
    };

    const finish = async () => {
        const prefs: RhemaPreferences = { church: church.trim(), speaker: speaker.trim(), translation };
        try {
            await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(prefs));
        } catch {
            // Preferences are optional; onboarding should never block on storage.
        }
        onComplete();
    };

    const bottomPad = Math.max(insets.bottom + 16, 32);

    // ---------- Step 1: the pitch ----------
    if (step === 0) {
        return (
            <View style={[styles.screen, { paddingBottom: bottomPad }]}>
                <Animated.View style={[styles.flex, { opacity: fade }]}>
                    <View style={styles.brandRow}>
                        <View style={styles.brandMark}><IconMic size={14} color={colors.accent} /></View>
                        <Text style={styles.brand}>Rhema</Text>
                    </View>

                    <View style={styles.wave} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                        {WAVE.map((h, i) => (
                            <View
                                key={i}
                                style={[styles.waveBar, {
                                    height: h,
                                    backgroundColor: i < 14 ? colors.accent : i < 24 ? colors.waveMid : colors.line,
                                }]}
                            />
                        ))}
                    </View>

                    <View style={styles.quote}>
                        <Text style={[styles.quoteLine, { color: colors.fadedText }]}>“…the vision is for an appointed time.</Text>
                        <Text style={[styles.quoteLine, { color: colors.muted }]}>Write it down. Make it plain.</Text>
                        <Text style={styles.quoteLine}>
                            Though it tarry, <Text style={styles.quoteHighlight}>wait for it</Text>.”
                        </Text>
                        <View style={styles.refTag}>
                            <IconBible size={12} color={colors.scripture} />
                            <Text style={styles.refTagText}>Habakkuk 2:3 · linked</Text>
                        </View>
                    </View>

                    <View style={styles.flex} />

                    <Text style={styles.hero} accessibilityRole="header">
                        Every word of the sermon, <Text style={styles.heroAccent}>kept.</Text>
                    </Text>
                    <Text style={styles.lede}>
                        Record the message in church. Get a clean transcript, the key points, and every scripture — opened in your Bible.
                    </Text>

                    <Dots index={0} />
                    <TouchableOpacity style={styles.primary} onPress={() => setStep(1)} accessibilityRole="button">
                        <Text style={styles.primaryText}>Get started</Text>
                        <IconArrowRight size={18} color={colors.onPaper} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.ghost} onPress={onSkip} accessibilityRole="button">
                        <Text style={styles.ghostText}>I already have an account</Text>
                    </TouchableOpacity>
                </Animated.View>
            </View>
        );
    }

    // ---------- Step 2: how it works ----------
    if (step === 1) {
        const steps = [
            { n: 'STEP 1', title: 'Record the service', body: 'Tap once. Recording carries on in the background while you listen.', icon: <IconMic size={18} color={colors.onAccent} />, primary: true },
            { n: 'STEP 2', title: 'Get the transcript', body: 'Word for word, with a summary and the key points.', icon: <IconList size={18} color={colors.text} /> },
            { n: 'STEP 3', title: 'Study every scripture', body: 'Each verse the preacher quotes is linked and opens in your Bible.', icon: <IconBible size={18} color={colors.scripture} /> },
        ];
        return (
            <View style={[styles.screen, { paddingBottom: bottomPad }]}>
                <Animated.View style={[styles.flex, { opacity: fade }]}>
                    <View style={styles.topRow}>
                        <TouchableOpacity style={styles.iconBtn} onPress={() => setStep(0)} accessibilityLabel="Back">
                            <IconArrowLeft size={18} color={colors.text} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={onSkip} style={styles.skip} accessibilityRole="button">
                            <Text style={styles.skipText}>Skip</Text>
                        </TouchableOpacity>
                    </View>

                    <Text style={styles.title} accessibilityRole="header">
                        From the pew to your notes in <Text style={styles.heroAccent}>minutes.</Text>
                    </Text>

                    <View style={styles.stepList}>
                        {steps.map((s) => (
                            <View key={s.n} style={styles.stepCard}>
                                <View style={[styles.stepIcon, s.primary && { backgroundColor: colors.accent }]}>{s.icon}</View>
                                <View style={styles.flex}>
                                    <Text style={eyebrow}>{s.n}</Text>
                                    <Text style={styles.stepTitle}>{s.title}</Text>
                                    <Text style={styles.stepBody}>{s.body}</Text>
                                </View>
                            </View>
                        ))}
                    </View>

                    <View style={styles.flex} />
                    <Dots index={1} />
                    <TouchableOpacity style={styles.primary} onPress={() => setStep(2)} accessibilityRole="button">
                        <Text style={styles.primaryText}>Continue</Text>
                    </TouchableOpacity>
                </Animated.View>
            </View>
        );
    }

    // ---------- Step 3: make it yours ----------
    return (
        <View style={[styles.screen, { paddingBottom: bottomPad }]}>
            <Animated.View style={[styles.flex, { opacity: fade }]}>
                <ScrollView style={styles.flex} contentContainerStyle={{ paddingBottom: 16 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                    <TouchableOpacity style={styles.iconBtn} onPress={() => setStep(1)} accessibilityLabel="Back">
                        <IconArrowLeft size={18} color={colors.text} />
                    </TouchableOpacity>

                    <Text style={[styles.title, { marginTop: 24 }]} accessibilityRole="header">Make it yours.</Text>
                    <Text style={styles.lede}>This helps us label sermons and quote scripture the way you read it.</Text>

                    <Text style={[eyebrow, styles.fieldLabel]} nativeID="churchLabel">YOUR CHURCH</Text>
                    <TextInput
                        style={styles.input}
                        value={church}
                        onChangeText={setChurch}
                        placeholder="e.g. Grace Chapel"
                        placeholderTextColor={colors.faint}
                        accessibilityLabelledBy="churchLabel"
                    />

                    <Text style={[eyebrow, styles.fieldLabel]} nativeID="speakerLabel">USUAL SPEAKER · OPTIONAL</Text>
                    <TextInput
                        style={styles.input}
                        value={speaker}
                        onChangeText={setSpeaker}
                        placeholder="Pastor's name"
                        placeholderTextColor={colors.faint}
                        accessibilityLabelledBy="speakerLabel"
                    />

                    <Text style={[eyebrow, styles.fieldLabel]}>BIBLE TRANSLATION</Text>
                    <View style={styles.pills}>
                        {TRANSLATIONS.map((t) => {
                            const on = t === translation;
                            return (
                                <TouchableOpacity
                                    key={t}
                                    onPress={() => setTranslation(t)}
                                    style={[styles.pill, on && styles.pillOn]}
                                    accessibilityRole="radio"
                                    accessibilityState={{ selected: on }}
                                >
                                    <Text style={[styles.pillText, on && styles.pillTextOn]}>{t}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <View style={styles.micCard}>
                        <View style={styles.stepIcon}><IconMic size={18} color={colors.text} /></View>
                        <View style={styles.flex}>
                            <Text style={styles.stepTitle}>Microphone</Text>
                            <Text style={styles.stepBody}>Needed to record sermons</Text>
                        </View>
                        <Switch
                            value={micAllowed}
                            onValueChange={toggleMic}
                            trackColor={{ false: colors.disabled, true: colors.accent }}
                            thumbColor={colors.text}
                            // react-native-web paints the 'on' knob teal unless told otherwise.
                            {...({ activeThumbColor: colors.text } as object)}
                            accessibilityLabel="Allow microphone"
                        />
                    </View>
                </ScrollView>

                <Dots index={2} />
                <TouchableOpacity style={[styles.primary, styles.primaryAccent]} onPress={finish} accessibilityRole="button">
                    <View style={styles.recDot} />
                    <Text style={styles.primaryText}>Start listening</Text>
                </TouchableOpacity>
            </Animated.View>
        </View>
    );
};

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.bg,
        paddingHorizontal: 24,
        paddingTop: 40,
    },
    flex: { flex: 1 },
    brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    brandMark: {
        width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: colors.accent,
        alignItems: 'center', justifyContent: 'center',
    },
    brand: { fontFamily: fonts.serif, fontSize: 24, color: colors.text },
    wave: { marginTop: 36, height: 110, flexDirection: 'row', alignItems: 'center', gap: 3 },
    waveBar: { width: 5, borderRadius: 3 },
    quote: { marginTop: 20, gap: 8 },
    quoteLine: { fontFamily: fonts.serif, fontSize: 19, lineHeight: 26, color: colors.text },
    quoteHighlight: { color: colors.scripture, textDecorationLine: 'underline' },
    refTag: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
    refTagText: { fontSize: 12, color: colors.scripture, fontFamily: fonts.sans },
    hero: { fontFamily: fonts.serif, fontSize: 44, lineHeight: 46, color: colors.text, letterSpacing: -0.5 },
    heroAccent: { color: colors.accent, fontStyle: 'italic' },
    lede: { marginTop: 14, fontSize: 15, lineHeight: 22, color: colors.muted, fontFamily: fonts.sans },
    dots: { flexDirection: 'row', gap: 6, marginTop: 28, marginBottom: 20 },
    dot: { width: 8, height: 4, borderRadius: 2, backgroundColor: colors.disabled },
    dotActive: { width: 22, backgroundColor: colors.text },
    primary: {
        height: 56, borderRadius: 28, backgroundColor: colors.paper,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    },
    primaryAccent: { backgroundColor: colors.accent, gap: 10 },
    primaryText: { color: colors.onPaper, fontSize: 16, fontWeight: '600', fontFamily: fonts.sans },
    recDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.onAccent },
    ghost: { height: 48, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
    ghostText: { color: colors.muted, fontSize: 14, fontFamily: fonts.sans },
    topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    iconBtn: {
        width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface,
        alignItems: 'center', justifyContent: 'center',
    },
    skip: { paddingVertical: 12, paddingHorizontal: 4 },
    skipText: { color: colors.muted, fontSize: 14, fontFamily: fonts.sans },
    title: { marginTop: 28, fontFamily: fonts.serif, fontSize: 36, lineHeight: 39, color: colors.text },
    stepList: { marginTop: 28, gap: 12 },
    stepCard: {
        backgroundColor: colors.surface, borderRadius: 22, padding: 18,
        flexDirection: 'row', gap: 14, alignItems: 'flex-start',
    },
    stepIcon: {
        width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceRaised,
        alignItems: 'center', justifyContent: 'center',
    },
    stepTitle: { marginTop: 3, fontSize: 16, fontWeight: '600', color: colors.text, fontFamily: fonts.sans },
    stepBody: { marginTop: 4, fontSize: 13, lineHeight: 19, color: colors.muted, fontFamily: fonts.sans },
    fieldLabel: { marginTop: 24, marginBottom: 8 },
    input: {
        height: 52, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line,
        backgroundColor: colors.surface, color: colors.text, fontSize: 15, paddingHorizontal: 16,
        fontFamily: fonts.sans,
        ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
    },
    pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    pill: {
        height: 40, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: colors.line,
        backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center',
    },
    pillOn: { backgroundColor: colors.paper, borderColor: colors.paper },
    pillText: { color: colors.text, fontSize: 14, fontWeight: '500', fontFamily: fonts.sans },
    pillTextOn: { color: colors.onPaper },
    micCard: {
        marginTop: 24, backgroundColor: colors.surface, borderRadius: 20, padding: 16,
        flexDirection: 'row', alignItems: 'center', gap: 14,
    },
});

export default OnboardingScreen;
