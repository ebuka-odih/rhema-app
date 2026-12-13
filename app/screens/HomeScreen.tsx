import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, Text, View, AppState } from 'react-native';

import { useSession } from '../services/auth';
import { Tab } from '../types';
import { Sermon } from '../types/sermon';
import {
  fetchSermons, extractKeyPoints, extractReferences, parseReference, sermonDateParts,
} from '../services/sermonService';
import { useRecording } from '../context/RecordingContext';
import { IconMic, IconChevronRight, IconBible } from '../components/Icons';
import { colors, fonts, radius, eyebrow } from '../theme/tokens';
import { notificationService } from '../services/notificationService';
import { fastingService } from '../services/fastingService';
import { cacheService } from '../services/cacheService';
import { ActiveFastCard } from '../components/home/ActiveFastCard';
import { FastingSession } from '../types';

interface HomeScreenProps {
  onNavigate: (screen: string) => void;
  onStartRecording?: () => void;
  onOpenSermon?: (id: string) => void;
  onOpenBible?: (book: string, chapter: number, verse?: number) => void;
}

const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigate, onStartRecording, onOpenSermon, onOpenBible }) => {
  const { isRecording } = useRecording();
  const { data: session } = useSession();
  const firstName = session?.user?.name ? session.user.name.trim().split(' ')[0] : "User";
  const dailyAffirmationsEnabled = session?.user?.settings?.dailyAffirmations ?? true;

  const time = new Date();
  const hours = time.getHours();
  let greeting = "Good morning";
  if (hours >= 12 && hours < 17) greeting = "Good afternoon";
  if (hours >= 17) greeting = "Good evening";

  const [dailyVerse, setDailyVerse] = React.useState({
    id: null as string | null,
    reference: "Psalms 145:18",
    text: "The Lord is near to all who call upon Him, to all who call upon Him in truth.",
    version: "NKJV",
    affirmation: "I am never alone, for the Lord is with me always.",
    theme: "Faith",
    backgroundImage: "https://images.unsplash.com/photo-1501854140801-50d01698950b?auto=format&fit=crop&w=800&q=80",
    likes: 0,
    shares: 0,
    downloads: 0,
    userLiked: false
  });

  const [sermons, setSermons] = React.useState<Sermon[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isVerseLoading, setIsVerseLoading] = React.useState(true);
  const [activeFast, setActiveFast] = React.useState<FastingSession | null>(null);

  const lastFetchDate = React.useRef<string>('');
  const lastAffirmationDate = React.useRef<string>('');

  const getLocalDateString = (date: Date = new Date()) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Fallback images for Daily Verse (Client-side rotation)
  const FALLBACK_BACKGROUNDS = [
    "https://images.unsplash.com/photo-1576360427338-b75e204055d8?q=80&w=1089&auto=format&fit=crop", // User provided
    "https://images.unsplash.com/photo-1504052434569-70ad5836ab65?auto=format&fit=crop&w=800&q=80",  // Nature
    "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80",  // Mountains
    "https://images.unsplash.com/photo-1448375240586-dfd8d395ea6c?auto=format&fit=crop&w=800&q=80",  // Forest
    "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=800&q=80",  // Stars
    "https://images.unsplash.com/photo-1505118380757-91f5f5631fc0?auto=format&fit=crop&w=800&q=80",  // Ocean
    "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=800&q=80",  // Dawn
  ];

  const scheduleDailyAffirmationIfNeeded = React.useCallback(async (verseData: any, dateString: string) => {
    if (!dailyAffirmationsEnabled) {
      lastAffirmationDate.current = '';
      try {
        await notificationService.clearAllDailyAffirmations();
      } catch (err) {
        console.error('Failed to clear daily affirmations:', err);
      }
      return;
    }

    if (!verseData?.id) return;
    if (lastAffirmationDate.current === dateString) return;

    try {
      await notificationService.scheduleDailyAffirmation(
        7,
        0,
        `${verseData.reference} ${verseData.text}`,
        verseData.affirmation || "I walk in God's grace today."
      );
      lastAffirmationDate.current = dateString;
    } catch (err) {
      console.error("Failed to schedule affirmation:", err);
    }
  }, [dailyAffirmationsEnabled]);

  const fetchDailyVerse = React.useCallback(async (skipCache = false) => {
    const now = new Date();
    const targetDateString = getLocalDateString(now);

    // Try cache first if not skipping
    if (!skipCache) {
      const cached = await cacheService.get<any>('daily_verse');
      if (cached && cached.fetchDate === targetDateString) {
        setDailyVerse(cached);
        setIsVerseLoading(false);
        scheduleDailyAffirmationIfNeeded(cached, targetDateString);
      }
    }

    if (targetDateString === lastFetchDate.current) return;

    try {
      const { bibleService } = await import('../services/bibleService');
      const verse = await bibleService.getDailyVerse(targetDateString);

      const dayOfMonth = now.getDate();
      const fallbackImage = FALLBACK_BACKGROUNDS[dayOfMonth % FALLBACK_BACKGROUNDS.length];

      if (verse && verse.id) {
        lastFetchDate.current = targetDateString;
        const isValidBackendImage = verse.background_image &&
          verse.background_image.startsWith('http') &&
          !verse.background_image.includes('source.unsplash.com');

        const bgImage = isValidBackendImage ? verse.background_image : fallbackImage;

        const verseData = {
          id: verse.id,
          reference: verse.reference,
          text: verse.text,
          version: verse.version,
          affirmation: verse.affirmation || "I walk in God's grace today.",
          theme: verse.theme || "Faith",
          backgroundImage: bgImage,
          likes: verse.likes_count || 0,
          shares: verse.shares_count || 0,
          downloads: verse.downloads_count || 0,
          userLiked: verse.user_liked || false,
          fetchDate: targetDateString
        };

        setDailyVerse(verseData);
        await cacheService.set('daily_verse', verseData);

        scheduleDailyAffirmationIfNeeded(verseData, targetDateString);
      }
    } catch (err) {
      console.error('getDailyVerse error:', err);
    } finally {
      setIsVerseLoading(false);
    }
  }, [scheduleDailyAffirmationIfNeeded]);

  React.useEffect(() => {
    fetchDailyVerse();

    const subscription = AppState.addEventListener('change', nextAppState => {
      if (nextAppState === 'active') {
        fetchDailyVerse();
      }
    });

    // Auto-refresh at midnight
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const msUntilMidnight = tomorrow.getTime() - now.getTime();

    // Add a small buffer (e.g., 10 seconds) to ensure server date has also flipped
    const midnightTimer = setTimeout(() => {
      fetchDailyVerse();
    }, msUntilMidnight + 10000);

    return () => {
      subscription.remove();
      clearTimeout(midnightTimer);
    };
  }, [session, fetchDailyVerse]);

  React.useEffect(() => {
    const syncAffirmations = async () => {
      const today = getLocalDateString();
      if (!dailyAffirmationsEnabled) {
        lastAffirmationDate.current = '';
        try {
          await notificationService.clearAllDailyAffirmations();
        } catch (err) {
          console.error('Failed to clear daily affirmations:', err);
        }
        return;
      }

      if (dailyVerse?.id) {
        scheduleDailyAffirmationIfNeeded(dailyVerse, today);
      }
    };

    syncAffirmations();
  }, [dailyAffirmationsEnabled, dailyVerse, scheduleDailyAffirmationIfNeeded]);

  React.useEffect(() => {
    const fetchData = async () => {
      const [cachedSermons, cachedFast] = await Promise.all([
        cacheService.get<Sermon[]>('home_sermons'),
        cacheService.get<FastingSession>('home_fast'),
      ]);
      if (cachedSermons) { setSermons(cachedSermons); setIsLoading(false); }
      if (cachedFast) setActiveFast(cachedFast);

      try {
        const [list, fast] = await Promise.all([
          fetchSermons(),
          fastingService.getActiveSession(),
        ]);
        setSermons(list);
        cacheService.set('home_sermons', list);

        if (fast && fast.status === 'active') {
          setActiveFast(fast);
          cacheService.set('home_fast', fast);
        } else {
          setActiveFast(null);
          cacheService.remove('home_fast');
        }
      } catch (err) {
        console.error('Home fetchData error:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [session]);

  const formattedDate = time.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  });

  const latest = sermons.find((s) => s.status !== 'processing' && s.status !== 'pending');
  const inProgress = sermons.find((s) => s.status === 'processing' || s.status === 'pending');
  const recent = sermons.filter((s) => s !== latest && s !== inProgress).slice(0, 3);
  const latestPoints = latest ? extractKeyPoints(latest.summary) : [];
  const latestRefs = latest ? extractReferences(latest).slice(0, 4) : [];

  const openVerse = () => {
    const ref = parseReference(dailyVerse.reference);
    if (ref && onOpenBible) onOpenBible(ref.book, ref.chapter, ref.verse);
    else onNavigate(Tab.BIBLE);
  };

  const record = () => (onStartRecording ? onStartRecording() : onNavigate(Tab.RECORD));
  const openSermon = (id: string) => (onOpenSermon ? onOpenSermon(id) : onNavigate(Tab.RECORD));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.date}>{formattedDate}</Text>
          <Text style={styles.greeting} accessibilityRole="header">
            {greeting}{firstName && firstName !== 'User' ? `, ${firstName}` : ''}.
          </Text>
        </View>
        <TouchableOpacity style={styles.avatar} onPress={() => onNavigate(Tab.MORE)} accessibilityLabel="Your profile">
          <Text style={styles.avatarText}>{(firstName || 'U').charAt(0).toUpperCase()}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.hero}>
        <Text style={eyebrow}>{isRecording ? 'RECORDING NOW' : 'READY FOR SERVICE?'}</Text>
        <TouchableOpacity
          style={styles.recordOuter}
          onPress={record}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={isRecording ? 'Open live recording' : 'Record a sermon'}
        >
          <View style={styles.recordMid}>
            <View style={styles.recordBtn}>
              {isRecording
                ? <View style={styles.recordSquare} />
                : <IconMic size={38} color={colors.onAccent} />}
            </View>
          </View>
        </TouchableOpacity>
        <Text style={styles.heroTitle}>{isRecording ? 'Recording in progress' : 'Record a sermon'}</Text>
        <Text style={styles.heroSub}>Transcript, summary and scriptures when you stop.</Text>
        <View style={styles.heroActions}>
          <TouchableOpacity style={styles.heroAction} onPress={() => onNavigate(Tab.RECORD)} accessibilityRole="button">
            <Text style={styles.heroActionText}>All sermons</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.heroAction} onPress={() => onNavigate(Tab.BIBLE)} accessibilityRole="button">
            <Text style={styles.heroActionText}>Open Bible</Text>
          </TouchableOpacity>
        </View>
      </View>

      {inProgress && (
        <TouchableOpacity style={styles.progressCard} onPress={() => openSermon(inProgress.id)} accessibilityRole="button">
          <View style={styles.spinner} />
          <View style={{ flex: 1 }}>
            <Text style={styles.progressTitle} numberOfLines={1}>{inProgress.title}</Text>
            <Text style={styles.progressSub}>Transcribing · you can leave this screen</Text>
          </View>
        </TouchableOpacity>
      )}

      <View style={styles.sectionHead}>
        <Text style={eyebrow}>LATEST SERMON</Text>
        {sermons.length > 0 && (
          <TouchableOpacity onPress={() => onNavigate(Tab.RECORD)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        )}
      </View>

      {latest ? (
        <TouchableOpacity style={styles.latest} onPress={() => openSermon(latest.id)} activeOpacity={0.9} accessibilityRole="button">
          <View style={styles.latestMeta}>
            <Text style={styles.latestMetaText}>{sermonDateParts(latest).long}</Text>
            <Text style={styles.latestMetaText}>{latest.duration}</Text>
          </View>
          <Text style={styles.latestTitle}>{latest.title}</Text>
          {latestPoints.length > 0 && (
            <View style={styles.points}>
              {latestPoints.map((p, i) => (
                <View key={i} style={styles.pointRow}>
                  <Text style={styles.pointNum}>{String(i + 1).padStart(2, '0')}</Text>
                  <Text style={styles.pointText} numberOfLines={2}>{p}</Text>
                </View>
              ))}
            </View>
          )}
          {latestRefs.length > 0 && (
            <View style={styles.chips}>
              {latestRefs.map((r) => (
                <View key={r} style={styles.chip}><Text style={styles.chipText}>{r}</Text></View>
              ))}
            </View>
          )}
        </TouchableOpacity>
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>{isLoading ? 'Loading your sermons…' : 'No sermons yet'}</Text>
          {!isLoading && (
            <Text style={styles.emptySub}>Tap the record button at your next service. Your transcript and key points will appear here.</Text>
          )}
        </View>
      )}

      {recent.length > 0 && (
        <>
          <Text style={[eyebrow, { marginTop: 30 }]}>EARLIER</Text>
          <View style={{ marginTop: 6 }}>
            {recent.map((s) => {
              const d = sermonDateParts(s);
              const refs = extractReferences(s);
              return (
                <TouchableOpacity key={s.id} style={styles.row} onPress={() => openSermon(s.id)} accessibilityRole="button">
                  <View style={styles.dateTile}>
                    <Text style={styles.dateMon}>{d.mon}</Text>
                    <Text style={styles.dateDay}>{d.day}</Text>
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.rowTitle} numberOfLines={1}>{s.title}</Text>
                    <Text style={styles.rowMeta} numberOfLines={1}>
                      {s.duration}{refs[0] ? ` · ${refs[0]}` : ''}
                    </Text>
                  </View>
                  <IconChevronRight size={16} color={colors.faint} />
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      )}

      {activeFast && (
        <View style={{ marginTop: 24 }}>
          <ActiveFastCard session={activeFast} onPress={() => onNavigate(Tab.JOURNEY)} />
        </View>
      )}

      {!isVerseLoading && !!dailyVerse.text && (
        <TouchableOpacity style={styles.verse} onPress={openVerse} activeOpacity={0.85} accessibilityRole="button">
          <View style={styles.verseHead}>
            <IconBible size={12} color={colors.scripture} />
            <Text style={styles.verseEyebrow}>VERSE FOR TODAY{dailyVerse.version ? ` · ${dailyVerse.version}` : ''}</Text>
          </View>
          <Text style={styles.verseText}>“{dailyVerse.text}”</Text>
          <Text style={styles.verseRef}>{dailyVerse.reference} · open in Bible</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 140 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  date: { fontSize: 13, color: colors.faint, fontFamily: fonts.sans },
  greeting: { marginTop: 4, fontFamily: fonts.serif, fontSize: 34, lineHeight: 38, color: colors.text },
  avatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceRaised,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: colors.text, fontSize: 15, fontWeight: '600', fontFamily: fonts.sans },

  hero: {
    marginTop: 22, borderRadius: radius.xxl, backgroundColor: colors.surface, padding: 22,
    alignItems: 'center', borderWidth: 1, borderColor: colors.lineSoft,
  },
  recordOuter: {
    marginTop: 18, width: 156, height: 156, borderRadius: 78, backgroundColor: colors.accentGlowOuter,
    alignItems: 'center', justifyContent: 'center',
  },
  recordMid: {
    width: 132, height: 132, borderRadius: 66, backgroundColor: colors.accentGlowInner,
    alignItems: 'center', justifyContent: 'center',
  },
  recordBtn: {
    width: 112, height: 112, borderRadius: 56, backgroundColor: colors.accent,
    alignItems: 'center', justifyContent: 'center',
  },
  recordSquare: { width: 30, height: 30, borderRadius: 6, backgroundColor: colors.onAccent },
  heroTitle: { marginTop: 14, fontFamily: fonts.serif, fontSize: 26, color: colors.text },
  heroSub: { marginTop: 4, fontSize: 13, color: colors.muted, fontFamily: fonts.sans, textAlign: 'center' },
  heroActions: { marginTop: 18, flexDirection: 'row', gap: 8, alignSelf: 'stretch' },
  heroAction: {
    flex: 1, height: 44, borderRadius: 14, backgroundColor: colors.surfaceRaised,
    alignItems: 'center', justifyContent: 'center',
  },
  heroActionText: { color: colors.text, fontSize: 13, fontWeight: '500', fontFamily: fonts.sans },

  progressCard: {
    marginTop: 14, borderRadius: 18, backgroundColor: colors.surface, padding: 16,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  spinner: {
    width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: colors.line,
    borderTopColor: colors.scripture, borderRightColor: colors.scripture,
  },
  progressTitle: { fontSize: 14, fontWeight: '500', color: colors.text, fontFamily: fonts.sans },
  progressSub: { marginTop: 2, fontSize: 12, color: colors.muted, fontFamily: fonts.sans },

  sectionHead: { marginTop: 30, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  seeAll: { fontSize: 13, color: colors.muted, fontFamily: fonts.sans },

  latest: { marginTop: 12, borderRadius: radius.xl, backgroundColor: colors.paper, padding: 20 },
  latestMeta: { flexDirection: 'row', justifyContent: 'space-between' },
  latestMetaText: { fontSize: 12, color: colors.onPaperMuted, fontFamily: fonts.sans },
  latestTitle: { marginTop: 10, fontFamily: fonts.serif, fontSize: 30, lineHeight: 32, color: colors.onPaper },
  points: { marginTop: 14, gap: 8 },
  pointRow: { flexDirection: 'row', gap: 10 },
  pointNum: { fontSize: 14, fontWeight: '600', color: colors.accent, fontFamily: fonts.sans, fontVariant: ['tabular-nums'] },
  pointText: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.line, fontFamily: fonts.sans },
  chips: { marginTop: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { height: 28, paddingHorizontal: 10, borderRadius: 14, backgroundColor: colors.paperChip, justifyContent: 'center' },
  chipText: { fontSize: 12, fontWeight: '500', color: colors.onPaper, fontFamily: fonts.sans },

  empty: { marginTop: 12, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.line, borderStyle: 'dashed', padding: 20 },
  emptyTitle: { fontFamily: fonts.serif, fontSize: 22, color: colors.text },
  emptySub: { marginTop: 6, fontSize: 14, lineHeight: 20, color: colors.muted, fontFamily: fonts.sans },

  row: {
    flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: colors.lineSoft,
  },
  dateTile: {
    width: 44, height: 44, borderRadius: 14, backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
  },
  dateMon: { fontSize: 10, color: colors.faint, fontFamily: fonts.sans },
  dateDay: { fontSize: 15, fontWeight: '600', color: colors.text, fontFamily: fonts.sans },
  rowTitle: { fontSize: 15, fontWeight: '500', color: colors.text, fontFamily: fonts.sans },
  rowMeta: { marginTop: 2, fontSize: 12, color: colors.muted, fontFamily: fonts.sans },

  verse: { marginTop: 24, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 18 },
  verseHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  verseEyebrow: { fontSize: 12, color: colors.scripture, letterSpacing: 0.6, fontFamily: fonts.sans },
  verseText: { marginTop: 8, fontFamily: fonts.serif, fontSize: 19, lineHeight: 26, color: colors.text },
  verseRef: { marginTop: 8, fontSize: 12, color: colors.muted, fontFamily: fonts.sans },
});

export default HomeScreen;
