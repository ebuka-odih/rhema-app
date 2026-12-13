import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconArrowRight, IconMic } from '../components/Icons';
import { colors, fonts } from '../theme/tokens';

interface WelcomeScreenProps {
  onGetStarted: () => void;
  onLogin: () => void;
  onTermsPress: () => void;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onGetStarted, onLogin, onTermsPress }) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom + 16, 32) }]}>
      <View style={styles.brandRow}>
        <View style={styles.brandMark}><IconMic size={14} color={colors.accent} /></View>
        <Text style={styles.brand}>Rhema</Text>
      </View>

      <View style={styles.spacer} />

      <View style={styles.ring} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={styles.ringInner}>
          <View style={styles.ringCore}>
            <IconMic size={36} color={colors.onAccent} />
          </View>
        </View>
      </View>

      <View style={styles.spacer} />

      <Text style={styles.title} accessibilityRole="header">
        Create your account to <Text style={styles.titleAccent}>keep every sermon.</Text>
      </Text>
      <Text style={styles.subtitle}>
        Your transcripts, summaries and scriptures are saved to your account and synced across your devices.
      </Text>

      <TouchableOpacity onPress={onGetStarted} style={styles.primaryButton} accessibilityRole="button">
        <Text style={styles.primaryButtonText}>Create account</Text>
        <IconArrowRight size={18} color={colors.onPaper} />
      </TouchableOpacity>

      <TouchableOpacity onPress={onLogin} style={styles.secondaryButton} accessibilityRole="button">
        <Text style={styles.secondaryButtonText}>I have an account</Text>
      </TouchableOpacity>

      <View style={styles.termsContainer}>
        <Text style={styles.termsText}>By continuing, you agree to our </Text>
        <TouchableOpacity onPress={onTermsPress} activeOpacity={0.7} hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}>
          <Text style={styles.linkText}>Terms of Service</Text>
        </TouchableOpacity>
        <Text style={styles.termsText}> and </Text>
        <TouchableOpacity onPress={onTermsPress} activeOpacity={0.7} hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}>
          <Text style={styles.linkText}>Privacy Policy</Text>
        </TouchableOpacity>
        <Text style={styles.termsText}>.</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: {
    width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: colors.accent,
    alignItems: 'center', justifyContent: 'center',
  },
  brand: { fontFamily: fonts.serif, fontSize: 24, color: colors.text },
  spacer: { flex: 1 },
  ring: {
    alignSelf: 'center', width: 200, height: 200, borderRadius: 100,
    backgroundColor: colors.accentGlowOuter, alignItems: 'center', justifyContent: 'center',
  },
  ringInner: {
    width: 150, height: 150, borderRadius: 75,
    backgroundColor: colors.accentGlowInner, alignItems: 'center', justifyContent: 'center',
  },
  ringCore: {
    width: 104, height: 104, borderRadius: 52,
    backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center',
  },
  title: { fontFamily: fonts.serif, fontSize: 38, lineHeight: 41, color: colors.text, letterSpacing: -0.3 },
  titleAccent: { color: colors.accent, fontStyle: 'italic' },
  subtitle: { marginTop: 12, marginBottom: 28, fontSize: 15, lineHeight: 22, color: colors.muted, fontFamily: fonts.sans },
  primaryButton: {
    height: 56, borderRadius: 28, backgroundColor: colors.paper,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  primaryButtonText: { color: colors.onPaper, fontSize: 16, fontWeight: '600', fontFamily: fonts.sans },
  secondaryButton: {
    height: 56, borderRadius: 28, marginTop: 12, borderWidth: 1, borderColor: colors.line,
    alignItems: 'center', justifyContent: 'center',
  },
  secondaryButtonText: { color: colors.text, fontSize: 16, fontWeight: '500', fontFamily: fonts.sans },
  termsContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 20 },
  termsText: { fontSize: 12, color: colors.faint, fontFamily: fonts.sans },
  linkText: { fontSize: 12, color: colors.text, textDecorationLine: 'underline', fontFamily: fonts.sans },
});

export default WelcomeScreen;
