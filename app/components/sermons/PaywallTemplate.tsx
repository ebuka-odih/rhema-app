import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { IconCheck, IconChevronRight, IconClose, IconStar } from '../Icons';
import { colors, fonts } from '../../theme/tokens';

interface PaywallTemplateProps {
    onClose: () => void;
    title: string;
    subtitle: string;
    countdownText?: string;
    benefits: string[];
    offerTitle: string;
    offerSubtext: string;
    offerPrice?: string;
    primaryLabel: string;
    onPrimary: () => void;
    primaryLoading?: boolean;
    secondaryLabel?: string;
    onSecondary?: () => void;
    secondaryLoading?: boolean;
    footerText: string;
}

const BenefitItem: React.FC<{ text: string }> = ({ text }) => (
    <View style={styles.benefitRow}>
        <View style={styles.checkBubble}>
            <IconCheck size={13} color={colors.onAccent} />
        </View>
        <Text style={styles.benefitText}>{text}</Text>
    </View>
);

export const PaywallTemplate: React.FC<PaywallTemplateProps> = ({
    onClose,
    title,
    subtitle,
    countdownText,
    benefits,
    offerTitle,
    offerSubtext,
    offerPrice,
    primaryLabel,
    onPrimary,
    primaryLoading = false,
    secondaryLabel,
    onSecondary,
    secondaryLoading = false,
    footerText,
}) => (
    <View style={styles.container}>

        <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            bounces={false}
        >
            <View style={styles.header}>
                <TouchableOpacity onPress={onClose} style={styles.closeButton} accessibilityLabel="Close" accessibilityRole="button">
                    <IconClose size={20} color={colors.text} />
                </TouchableOpacity>
            </View>

            <View style={styles.heroCard}>
                <View style={styles.badge}>
                    <IconStar size={14} color={colors.scripture} />
                    <Text style={styles.badgeText}>PRO UNLOCK</Text>
                </View>

                <Text style={styles.title}>{title}</Text>
                <Text style={styles.subtitle}>{subtitle}</Text>
                {!!countdownText && <Text style={styles.countdownText}>{countdownText}</Text>}
            </View>

            <View style={styles.benefitsCard}>
                {benefits.map((benefit) => (
                    <BenefitItem key={benefit} text={benefit} />
                ))}
            </View>

            <View style={styles.offerCard}>
                <Text style={styles.offerTitle}>{offerTitle}</Text>
                {!!offerPrice && <Text style={styles.offerPrice}>{offerPrice}</Text>}
                <Text numberOfLines={1} ellipsizeMode="tail" style={styles.offerSubtext}>{offerSubtext}</Text>
            </View>

            <TouchableOpacity
                style={[styles.primaryCta, primaryLoading && styles.buttonDisabled]}
                onPress={onPrimary}
                activeOpacity={0.9}
                disabled={primaryLoading}
            >
                {primaryLoading ? (
                    <ActivityIndicator color={colors.onAccent} />
                ) : (
                    <>
                        <Text style={styles.primaryCtaText}>{primaryLabel}</Text>
                        <IconChevronRight size={18} color={colors.onAccent} />
                    </>
                )}
            </TouchableOpacity>

            {!!secondaryLabel && !!onSecondary && (
                <TouchableOpacity
                    style={[styles.secondaryCta, secondaryLoading && styles.buttonDisabled]}
                    onPress={onSecondary}
                    disabled={secondaryLoading}
                >
                    {secondaryLoading ? (
                        <ActivityIndicator color={colors.text} />
                    ) : (
                        <Text style={styles.secondaryCtaText}>{secondaryLabel}</Text>
                    )}
                </TouchableOpacity>
            )}

            <Text style={styles.footerText}>{footerText}</Text>
        </ScrollView>
    </View>
);

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.bg,
        paddingHorizontal: 20,
    },
    scrollContent: {
        paddingBottom: 28,
    },
    header: {
        alignItems: 'flex-end',
        paddingTop: 12,
    },
    closeButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    heroCard: {
        marginTop: 16,
        marginBottom: 24,
    },
    badge: {
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        height: 30,
        borderRadius: 15,
        backgroundColor: colors.scriptureBg,
        marginBottom: 18,
    },
    badgeText: {
        color: colors.scripture,
        fontSize: 11,
        fontWeight: '600',
        letterSpacing: 1,
        fontFamily: fonts.sans,
    },
    title: {
        fontFamily: fonts.serif,
        fontSize: 36,
        lineHeight: 40,
        color: colors.text,
        marginBottom: 12,
    },
    subtitle: {
        fontSize: 15,
        lineHeight: 22,
        color: colors.muted,
        fontFamily: fonts.sans,
    },
    countdownText: {
        marginTop: 12,
        fontSize: 13,
        color: colors.scripture,
        fontWeight: '500',
        fontFamily: fonts.sans,
    },
    benefitsCard: {
        backgroundColor: colors.surface,
        borderRadius: 22,
        padding: 18,
        gap: 14,
        marginBottom: 16,
    },
    benefitRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    checkBubble: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: colors.accent,
        alignItems: 'center',
        justifyContent: 'center',
    },
    benefitText: {
        flex: 1,
        fontSize: 15,
        lineHeight: 21,
        color: colors.text,
        fontFamily: fonts.sans,
    },
    offerCard: {
        backgroundColor: colors.paper,
        borderRadius: 22,
        padding: 18,
        marginBottom: 20,
    },
    offerTitle: {
        fontFamily: fonts.serif,
        fontSize: 24,
        color: colors.onPaper,
    },
    offerPrice: {
        marginTop: 4,
        fontSize: 15,
        fontWeight: '600',
        color: colors.onPaper,
        fontFamily: fonts.sans,
    },
    offerSubtext: {
        marginTop: 4,
        fontSize: 14,
        color: colors.onPaperMuted,
        fontFamily: fonts.sans,
    },
    primaryCta: {
        height: 56,
        borderRadius: 28,
        backgroundColor: colors.accent,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    primaryCtaText: {
        color: colors.onAccent,
        fontSize: 16,
        fontWeight: '600',
        fontFamily: fonts.sans,
    },
    secondaryCta: {
        height: 52,
        marginTop: 10,
        borderRadius: 26,
        borderWidth: 1,
        borderColor: colors.line,
        alignItems: 'center',
        justifyContent: 'center',
    },
    secondaryCtaText: {
        color: colors.text,
        fontSize: 15,
        fontWeight: '500',
        fontFamily: fonts.sans,
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    footerText: {
        marginTop: 16,
        textAlign: 'center',
        fontSize: 12,
        lineHeight: 18,
        color: colors.faint,
        fontFamily: fonts.sans,
    },
});
