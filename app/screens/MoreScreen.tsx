import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Image, Switch, Alert } from 'react-native';
import { useSession, signOut } from '../services/auth';
import {
  IconUser, IconSettings, IconBell, IconLock,
  IconShield, IconStar, IconLogout,
  IconChevronRight, IconArrowLeft, IconShare, IconBible
} from '../components/Icons';
import QRCodeScreen from './QRCodeScreen';

import PersonalInfoScreen from './settings/PersonalInfoScreen';
import SecurityScreen from './settings/SecurityScreen';
import SubscriptionScreen from './settings/SubscriptionScreen';
import NotificationSettingsScreen from './settings/NotificationSettingsScreen';
import PrivacyScreen from './settings/PrivacyScreen';
import AboutScreen from './settings/AboutScreen';
import TermsOfServiceScreen from './settings/TermsOfServiceScreen';
import PrivacyPolicyScreen from './settings/PrivacyPolicyScreen';
import SavedVersesScreen from './SavedVersesScreen';
import { useSubscription } from '../context/SubscriptionContext';
import { colors, eyebrow, fonts } from '../theme/tokens';

const SettingsItem: React.FC<{
  icon: React.ReactNode;
  label: string;
  value?: string;
  onPress?: () => void;
  showChevron?: boolean;
  isDanger?: boolean;
}> = ({ icon, label, value, onPress, showChevron = true, isDanger = false }) => (
  <TouchableOpacity
    style={styles.settingsItem}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <View style={styles.settingsItemLeft}>
      <View style={[styles.iconContainer, isDanger && styles.dangerIconContainer]}>
        {icon}
      </View>
      <Text style={[styles.settingsLabel, isDanger && styles.dangerText]}>{label}</Text>
    </View>
    <View style={styles.settingsItemRight}>
      {value && <Text style={styles.settingsValue}>{value}</Text>}
      {showChevron && <IconChevronRight size={20} color={colors.faint} />}
    </View>
  </TouchableOpacity>
);

type SettingsView = 'MAIN' | 'SAVED_VERSES' | 'PERSONAL_INFO' | 'SECURITY' | 'SUBSCRIPTION' | 'NOTIFICATIONS' | 'PRIVACY' | 'ABOUT' | 'QR_CODE' | 'TERMS_OF_SERVICE' | 'PRIVACY_POLICY';

interface MoreScreenProps {
  entryView?: SettingsView | null;
  onEntryViewHandled?: () => void;
  /** Opens the Bible tab at a verse. */
  onOpenVerse?: (book: string, chapter: number, verse: number) => void;
}

const MoreScreen: React.FC<MoreScreenProps> = ({ entryView = null, onEntryViewHandled, onOpenVerse }) => {
  const { data: session } = useSession();
  const { isPro } = useSubscription();
  const user = session?.user;
  const [currentView, setCurrentView] = React.useState<SettingsView>('MAIN');
  const [previousView, setPreviousView] = React.useState<SettingsView>('MAIN');

  React.useEffect(() => {
    if (!entryView) return;
    setPreviousView('MAIN');
    setCurrentView(entryView);
    onEntryViewHandled?.();
  }, [entryView, onEntryViewHandled]);

  const navigateTo = (view: SettingsView) => {
    setPreviousView(currentView);
    setCurrentView(view);
  };

  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to log out?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Logout", style: "destructive", onPress: async () => await signOut() }
      ]
    );
  };

  if (currentView === 'SAVED_VERSES') {
    return (
      <SavedVersesScreen
        onBack={() => setCurrentView('MAIN')}
        onOpenVerse={(book, chapter, verse) => onOpenVerse?.(book, chapter, verse)}
      />
    );
  }
  if (currentView === 'PERSONAL_INFO') return <PersonalInfoScreen onBack={() => setCurrentView('MAIN')} />;
  if (currentView === 'SECURITY') return <SecurityScreen onBack={() => setCurrentView('MAIN')} />;
  if (currentView === 'SUBSCRIPTION') return <SubscriptionScreen onBack={() => setCurrentView('MAIN')} />;
  if (currentView === 'NOTIFICATIONS') return <NotificationSettingsScreen onBack={() => setCurrentView('MAIN')} />;
  if (currentView === 'PRIVACY') return <PrivacyScreen onBack={() => setCurrentView('MAIN')} onToS={() => navigateTo('TERMS_OF_SERVICE')} onPrivacy={() => navigateTo('PRIVACY_POLICY')} />;
  if (currentView === 'ABOUT') return <AboutScreen onBack={() => setCurrentView('MAIN')} onToS={() => navigateTo('TERMS_OF_SERVICE')} onPrivacy={() => navigateTo('PRIVACY_POLICY')} />;
  if (currentView === 'TERMS_OF_SERVICE') return <TermsOfServiceScreen onBack={() => setCurrentView(previousView)} />;
  if (currentView === 'PRIVACY_POLICY') return <PrivacyPolicyScreen onBack={() => setCurrentView(previousView)} />;
  if (currentView === 'QR_CODE') return <QRCodeScreen onBack={() => setCurrentView('MAIN')} />;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>You</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* User Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileInfo}>
            <View style={styles.avatarContainer}>
              <Text style={styles.avatarText}>
                {user?.name?.charAt(0) || 'U'}
              </Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={styles.userName}>{user?.name || 'Guest User'}</Text>
              <Text style={styles.userEmail}>{user?.email || 'No email'}</Text>
              <View style={styles.badgeContainer}>
                <View style={[styles.badge, isPro ? styles.proBadge : styles.freeBadge]}>
                  <IconStar size={12} color={isPro ? colors.scripture : colors.faint} />
                  <Text style={[styles.badgeText, isPro ? styles.proBadgeText : styles.freeBadgeText]}>
                    {isPro ? 'PRO MEMBER' : 'FREE PLAN'}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Library */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Library</Text>
          <View style={styles.sectionCard}>
            <SettingsItem
              icon={<IconBible size={20} color={colors.text} />}
              label="Saved verses"
              onPress={() => navigateTo('SAVED_VERSES')}
            />
          </View>
        </View>

        {/* Account Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Settings</Text>
          <View style={styles.sectionCard}>
            <SettingsItem
              icon={<IconUser size={20} color={colors.text} />}
              label="Personal Information"
              onPress={() => navigateTo('PERSONAL_INFO')}
            />
            <View style={styles.divider} />
            <SettingsItem
              icon={<IconLock size={20} color={colors.text} />}
              label="Sign-in & security"
              onPress={() => navigateTo('SECURITY')}
            />
            <View style={styles.divider} />
            <SettingsItem
              icon={<IconStar size={20} color={colors.text} />}
              label="Subscription Plan"
              value={isPro ? 'Rhema Daily Pro' : 'Free'}
              onPress={() => navigateTo('SUBSCRIPTION')}
            />
          </View>
        </View>

        {/* Preferences Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          <View style={styles.sectionCard}>
            <SettingsItem
              icon={<IconBell size={20} color={colors.text} />}
              label="Notifications"
              onPress={() => navigateTo('NOTIFICATIONS')}
            />
            <View style={styles.divider} />
            <SettingsItem
              icon={<IconShield size={20} color={colors.text} />}
              label="Privacy & Permissions"
              onPress={() => navigateTo('PRIVACY')}
            />
          </View>
        </View>

        {/* Support Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support & About</Text>
          <View style={styles.sectionCard}>
            <SettingsItem
              icon={<IconShare size={20} color={colors.text} />}
              label="Share App"
              onPress={() => navigateTo('QR_CODE')}
            />
            <View style={styles.divider} />
            <SettingsItem
              icon={<IconStar size={20} color={colors.text} />}
              label="About Rhema Daily"
              onPress={() => navigateTo('ABOUT')}
            />
          </View>
        </View>

        {/* Danger Zone */}
        <View style={styles.section}>
          <View style={styles.sectionCard}>
            <SettingsItem
              icon={<IconLogout size={20} color={colors.accent} />}
              label="Logout"
              onPress={handleLogout}
              isDanger
              showChevron={false}
            />
          </View>
        </View>

        <Text style={styles.versionText}>Version 1.0.0 (Build 12)</Text>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 16,
    backgroundColor: colors.bg,
  },
  title: {
    fontSize: 38,
    fontWeight: '400',
    color: colors.text,
    fontFamily: fonts.serif,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 24,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: colors.lineSoft,
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.accent,
  },
  avatarText: {
    fontSize: 34,
    fontFamily: fonts.serif,
    color: colors.text,
  },
  userInfo: {
    flex: 1,
    gap: 4,
  },
  userName: {
    fontSize: 24,
    fontFamily: fonts.serif,
    color: colors.text,
  },
  userEmail: {
    fontSize: 14,
    color: colors.muted,
    marginBottom: 8,
  },
  badgeContainer: {
    flexDirection: 'row',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  proBadge: {
    backgroundColor: 'rgba(232, 80, 58, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(232, 80, 58, 0.3)',
  },
  freeBadge: {
    backgroundColor: colors.lineSoft,
    borderWidth: 1,
    borderColor: colors.line,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  proBadgeText: {
    color: colors.accent,
  },
  freeBadgeText: {
    color: colors.faint,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    ...eyebrow,
    textTransform: 'uppercase',
    marginBottom: 12,
    marginLeft: 4,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.lineSoft,
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: colors.surface,
  },
  settingsItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceRaised,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dangerIconContainer: {
    backgroundColor: 'rgba(232, 80, 58, 0.1)',
  },
  settingsLabel: {
    fontSize: 16,
    color: colors.text,
    fontWeight: '500',
  },
  dangerText: {
    color: colors.accent,
  },
  settingsItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  settingsValue: {
    fontSize: 14,
    color: colors.faint,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    marginLeft: 68,
  },
  versionText: {
    fontSize: 12,
    color: colors.line,
    textAlign: 'center',
    marginTop: 20,
  },
});

export default MoreScreen;
