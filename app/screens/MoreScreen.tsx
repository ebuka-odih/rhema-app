import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Image, Switch, Alert } from 'react-native';
import { useSession, signOut } from '../services/auth';
import {
  IconUser, IconSettings, IconBell, IconLock,
  IconShield, IconStar, IconLogout,
  IconChevronRight, IconArrowLeft, IconShare, IconJourney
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
import { useSubscription } from '../context/SubscriptionContext';
import { fonts } from '../theme/tokens';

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
      {showChevron && <IconChevronRight size={20} color="#8A8279" />}
    </View>
  </TouchableOpacity>
);

type SettingsView = 'MAIN' | 'PERSONAL_INFO' | 'SECURITY' | 'SUBSCRIPTION' | 'NOTIFICATIONS' | 'PRIVACY' | 'ABOUT' | 'QR_CODE' | 'TERMS_OF_SERVICE' | 'PRIVACY_POLICY';

interface MoreScreenProps {
  entryView?: SettingsView | null;
  onEntryViewHandled?: () => void;
  /** Opens journaling, prayer and fasting (the former Journey tab). */
  onOpenJourney?: () => void;
}

const MoreScreen: React.FC<MoreScreenProps> = ({ entryView = null, onEntryViewHandled, onOpenJourney }) => {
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
                  <IconStar size={12} color={isPro ? '#FFD700' : '#8A8279'} />
                  <Text style={[styles.badgeText, isPro ? styles.proBadgeText : styles.freeBadgeText]}>
                    {isPro ? 'PRO MEMBER' : 'FREE PLAN'}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {onOpenJourney && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Journey</Text>
            <View style={styles.sectionCard}>
              <SettingsItem
                icon={<IconJourney size={20} color="#F4EFE8" />}
                label="Journal, prayer & fasting"
                onPress={onOpenJourney}
              />
            </View>
          </View>
        )}

        {/* Account Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Settings</Text>
          <View style={styles.sectionCard}>
            <SettingsItem
              icon={<IconUser size={20} color="#F4EFE8" />}
              label="Personal Information"
              onPress={() => navigateTo('PERSONAL_INFO')}
            />
            <View style={styles.divider} />
            <SettingsItem
              icon={<IconLock size={20} color="#F4EFE8" />}
              label="Password & Security"
              onPress={() => navigateTo('SECURITY')}
            />
            <View style={styles.divider} />
            <SettingsItem
              icon={<IconStar size={20} color="#F4EFE8" />}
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
              icon={<IconBell size={20} color="#F4EFE8" />}
              label="Notifications"
              onPress={() => navigateTo('NOTIFICATIONS')}
            />
            <View style={styles.divider} />
            <SettingsItem
              icon={<IconShield size={20} color="#F4EFE8" />}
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
              icon={<IconShare size={20} color="#F4EFE8" />}
              label="Share App"
              onPress={() => navigateTo('QR_CODE')}
            />
            <View style={styles.divider} />
            <SettingsItem
              icon={<IconStar size={20} color="#F4EFE8" />}
              label="About Rhema Daily"
              onPress={() => navigateTo('ABOUT')}
            />
          </View>
        </View>

        {/* Danger Zone */}
        <View style={styles.section}>
          <View style={styles.sectionCard}>
            <SettingsItem
              icon={<IconLogout size={20} color="#E8503A" />}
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
    backgroundColor: '#000000',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 16,
    backgroundColor: '#000000',
  },
  title: {
    fontSize: 38,
    fontWeight: '400',
    color: '#F4EFE8',
    fontFamily: fonts.serif,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  profileCard: {
    backgroundColor: '#161412',
    borderRadius: 24,
    padding: 24,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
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
    backgroundColor: '#161412',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E8503A',
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#F4EFE8',
  },
  userInfo: {
    flex: 1,
    gap: 4,
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#F4EFE8',
  },
  userEmail: {
    fontSize: 14,
    color: '#A39B91',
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
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  proBadgeText: {
    color: '#E8503A',
  },
  freeBadgeText: {
    color: '#8A8279',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8A8279',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
    marginLeft: 4,
  },
  sectionCard: {
    backgroundColor: '#161412',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#161412',
  },
  settingsItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#161412',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dangerIconContainer: {
    backgroundColor: 'rgba(232, 80, 58, 0.1)',
  },
  settingsLabel: {
    fontSize: 16,
    color: '#F4EFE8',
    fontWeight: '500',
  },
  dangerText: {
    color: '#E8503A',
  },
  settingsItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  settingsValue: {
    fontSize: 14,
    color: '#8A8279',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    marginLeft: 68,
  },
  versionText: {
    fontSize: 12,
    color: '#2A2622',
    textAlign: 'center',
    marginTop: 20,
  },
});

export default MoreScreen;
