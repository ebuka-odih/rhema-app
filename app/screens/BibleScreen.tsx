import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, Platform, Share, Alert, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { bibleService, BibleVersion, BibleChapter, BibleBook } from '../services/bibleService';
import { IconNote, IconArrowLeft } from '../components/Icons';
import { colors, fonts } from '../theme/tokens';
import { offlineBibleService, SetupStep, OfflineDownloadState } from '../services/offlineBibleService';

// Extracted Components
import { BibleHeader } from '../components/bible/BibleHeader';
import { VersionSelector } from '../components/bible/VersionSelector';
import { BookChapterSelector } from '../components/bible/BookChapterSelector';
import { ReaderView } from '../components/bible/ReaderView';
import { FloatingControls } from '../components/bible/FloatingControls';
import { FontSettingsMenu } from '../components/bible/FontSettingsMenu';
import { HighlightMenu } from '../components/bible/HighlightMenu';
import { BibleSearchModal } from '../components/bible/BibleSearchModal';
import { BibleShareModal } from '../components/bible/BibleShareModal';
import { OfflineSetupProgress } from '../components/bible/OfflineSetupProgress';
import { useSubscription } from '../context/SubscriptionContext';
import { BibleHighlight, BibleBookmark } from '../types';

/** Where the reader was opened from, so it can link back to that moment. */
export interface BibleOrigin {
  sermonId: string;
  sermonTitle: string;
}

interface BibleScreenProps {
  initialBook?: string;
  initialChapter?: number;
  initialVerse?: number;
  onNavigateNote?: (content?: string) => void;
  origin?: BibleOrigin;
  onBackToOrigin?: () => void;
}

const BibleScreen: React.FC<BibleScreenProps> = ({ initialBook, initialChapter, initialVerse, onNavigateNote, origin, onBackToOrigin }) => {
  const isMountedRef = useRef(true);
  const { isPro } = useSubscription();

  const [fontSize, setFontSize] = useState(18);
  const [chapter, setChapter] = useState(initialChapter || 1);
  const [book, setBook] = useState(initialBook || "Genesis");
  const [targetVerse, setTargetVerse] = useState<number | null>(initialVerse || null);
  const [version, setVersion] = useState<BibleVersion>({
    id: 'NEW KING JAMES VERSION',
    name: 'NEW KING JAMES VERSION',
    short_name: 'NKJV'
  });

  const [showFontMenu, setShowFontMenu] = useState(false);
  const [showVersionMenu, setShowVersionMenu] = useState(false);
  const [showBookModal, setShowBookModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);

  const [versions, setVersions] = useState<BibleVersion[]>([]);
  const [books, setBooks] = useState<BibleBook[]>([]);
  const [currentBookData, setCurrentBookData] = useState<BibleBook | null>(null);
  const [bibleData, setBibleData] = useState<BibleChapter | null>(null);
  const [loading, setLoading] = useState(true);
  const [isInitializing, setIsInitializing] = useState(true);

  // Highlighting State
  const [highlights, setHighlights] = useState<BibleHighlight[]>([]);
  const [bookmarks, setBookmarks] = useState<BibleBookmark[]>([]);
  const [selectedVerses, setSelectedVerses] = useState<number[]>([]);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareText, setShareText] = useState('');
  const [shareReference, setShareReference] = useState('');
  const [offlineSteps, setOfflineSteps] = useState<SetupStep[]>([]);
  const [offlineVisible, setOfflineVisible] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const [offlineBusy, setOfflineBusy] = useState(false);

  // Persistence Key
  const BIBLE_STATE_KEY = 'last_read_bible_state';

  // Fetch Versions and Persistence on Mount
  useEffect(() => {
    const init = async () => {
      console.log('[BIBLE] Initializing BibleScreen...');
      try {
        // 1. Get versions (Sync if possible)
        let availableVersions = bibleService.getVersionsSync();
        if (!availableVersions) {
          availableVersions = await bibleService.getVersions();
        }
        setVersions(availableVersions || []);
        console.log('[BIBLE] Versions loaded:', availableVersions?.length);

        // 2. Load persisted state
        const savedState = await AsyncStorage.getItem(BIBLE_STATE_KEY);
        console.log('[BIBLE] Saved state from storage:', savedState);

        let initialVersion = availableVersions?.find(v => v.short_name === 'NKJV' || v.id.includes('KING JAMES'))
          || availableVersions?.[0]
          || { id: 'NEW KING JAMES VERSION', name: 'NEW KING JAMES VERSION', short_name: 'NKJV' };

        let currentBook = initialBook || "Genesis";
        let currentChapterNum = initialChapter || 1;

        if (savedState) {
          try {
            const parsed = JSON.parse(savedState);
            const versionExists = availableVersions?.find(v => v.id === parsed.versionId);
            if (versionExists) {
              initialVersion = versionExists;
              console.log('[BIBLE] Version restored from save:', initialVersion.id);
            }

            // Only use saved book/chapter if NOT provided via props
            if (!initialBook) {
              currentBook = parsed.book || currentBook;
            }
            if (!initialChapter) {
              currentChapterNum = parsed.chapter || currentChapterNum;
            }
          } catch (pe) {
            console.error('[BIBLE] Error parsing saved state:', pe);
          }
        }

        setVersion(initialVersion);
        setBook(currentBook);
        setChapter(currentChapterNum);

        // 3. Try to get everything else Sync first for instant render
        const syncBooks = bibleService.getBooksSync(initialVersion.id);
        const syncChapter = bibleService.getChapterSync(initialVersion.id, currentBook, currentChapterNum);

        if (syncBooks && syncChapter) {
          console.log('[BIBLE] Using sync cache for books and chapter');
          setBooks(syncBooks);
          const bookData = syncBooks.find(b => b.name === currentBook) || syncBooks[0];
          setCurrentBookData(bookData);
          setBibleData(syncChapter);
          setLoading(false);
          // Still fetch fresh highlights and bookmarks in background
          bibleService.getHighlightsForChapter(initialVersion.id, currentBook, currentChapterNum).then(setHighlights);
          bibleService.getBookmarksForChapter(initialVersion.id, currentBook, currentChapterNum).then(setBookmarks);
        } else {
          console.log('[BIBLE] Falling back to async fetch for books/chapter');
          // Fallback to Async fetch
          const [availableBooks, initialData, initialHighlights] = await Promise.all([
            bibleService.getBooks(initialVersion.id),
            bibleService.getChapter(initialVersion.id, currentBook, currentChapterNum),
            bibleService.getHighlightsForChapter(initialVersion.id, currentBook, currentChapterNum)
          ]);

          setBooks(availableBooks);
          const bookData = availableBooks.find(b => b.name === currentBook) || availableBooks[0];
          setCurrentBookData(bookData);
          setBibleData(initialData);
          setHighlights(initialHighlights || []);

          // Fetch bookmarks in background
          bibleService.getBookmarksForChapter(initialVersion.id, currentBook, currentChapterNum)
            .then(setBookmarks);

          setLoading(false);
        }
      } catch (e) {
        console.error('[BIBLE] Bible init error:', e);
      } finally {
        console.log('[BIBLE] Initialization complete');
        setIsInitializing(false);
      }
    };
    init();
  }, []);

  // Update state when initial props change (external navigation)
  useEffect(() => {
    if (initialBook) setBook(initialBook);
    if (initialChapter) setChapter(initialChapter);
    if (initialVerse) {
      setTargetVerse(initialVerse);
      setSelectedVerses([initialVerse]);
    }
  }, [initialBook, initialChapter, initialVerse]);

  // Save state whenever it changes
  useEffect(() => {
    if (!isInitializing && version && book && chapter) {
      console.log('[BIBLE] Auto-saving state:', { versionId: version.id, book, chapter });
      AsyncStorage.setItem(BIBLE_STATE_KEY, JSON.stringify({
        versionId: version.id,
        book,
        chapter
      })).catch(err => console.error('[BIBLE] Save error:', err));
    }
  }, [version, book, chapter, isInitializing]);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const checkOffline = async () => {
      try {
        const ready = await offlineBibleService.isBibleDownloaded(version.id);
        if (isMounted) setOfflineReady(ready);
      } catch (err) {
        console.error('[BIBLE] Offline check failed:', err);
      }
    };
    checkOffline();

    const unsubscribe = offlineBibleService.subscribeDownload((state: OfflineDownloadState | null) => {
      if (!state || state.version !== version.id) {
        if (isMounted) {
          setOfflineBusy(false);
        }
        return;
      }
      if (!isMounted) return;

      setOfflineSteps(state.steps || []);
      const busy = state.status === 'downloading' || state.status === 'installing' || state.status === 'finalizing';
      setOfflineBusy(busy);
      if (state.status === 'complete') {
        setOfflineReady(true);
      }
      if (state.status === 'error') {
        setOfflineReady(false);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [version.id]);

  const startOfflineSetup = async () => {
    if (offlineBusy) {
      setOfflineVisible(true);
      return;
    }

    setOfflineVisible(true);
    try {
      await offlineBibleService.startDownload(version.id);
      if (isMountedRef.current) {
        Alert.alert('Offline Ready', 'This Bible version is now available without an internet connection.');
      }
    } catch (err) {
      console.error('[BIBLE] Offline setup error:', err);
      if (isMountedRef.current) {
        Alert.alert('Offline Setup Failed', 'We could not download the Bible for offline use. Please check your connection and try again.');
      }
    }
  };

  const handleOfflinePress = async () => {
    if (offlineBusy) {
      setOfflineVisible(true);
      return;
    }
    const ready = await offlineBibleService.isBibleDownloaded(version.id);
    if (ready) {
      Alert.alert(
        'Offline Ready',
        'This version is already downloaded for offline use.',
        [
          { text: 'OK' },
          { text: 'Re-download', style: 'destructive', onPress: startOfflineSetup }
        ]
      );
      return;
    }

    Alert.alert(
      'Download for Offline',
      'This will download the full Bible so you can read without an internet connection.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Download', onPress: startOfflineSetup }
      ]
    );
  };

  const activeOfflineStep = offlineSteps.find(s => s.status === 'loading');
  const offlineLabel = activeOfflineStep?.label || 'Preparing offline download...';
  const percentMatch = offlineLabel.match(/(\d+)%/);
  const offlinePercent = percentMatch ? percentMatch[1] : null;

  // Fetch Chapter Content & Highlights
  useEffect(() => {
    if (isInitializing) return;

    const fetchChapter = async () => {
      // Avoid redundant fetches if we already have the right data
      if (bibleData &&
        bibleData.version === version.id &&
        bibleData.book === book &&
        bibleData.chapter === chapter.toString()) {
        return;
      }

      const cached = bibleService.getChapterSync(version.id, book, chapter);
      if (cached) {
        setBibleData(cached);
        setLoading(false);
        // Still fetch highlights and bookmarks in background
        const [chapterHighlights, chapterBookmarks] = await Promise.all([
          bibleService.getHighlightsForChapter(version.id, book, chapter),
          bibleService.getBookmarksForChapter(version.id, book, chapter)
        ]);
        setHighlights(chapterHighlights || []);
        setBookmarks(chapterBookmarks || []);
      } else {
        setLoading(true);
        const [chapterData, chapterHighlights, chapterBookmarks] = await Promise.all([
          bibleService.getChapter(version.id, book, chapter),
          bibleService.getHighlightsForChapter(version.id, book, chapter),
          bibleService.getBookmarksForChapter(version.id, book, chapter)
        ]);
        setBibleData(chapterData);
        setHighlights(chapterHighlights || []);
        setBookmarks(chapterBookmarks || []);
        setLoading(false);
      }
      setSelectedVerses([]); // Clear selection

      // Prefetch Next Chapter for seamless offline/fast reading
      if (currentBookData) {
        if (chapter < currentBookData.chapters) {
          bibleService.getChapter(version.id, book, chapter + 1);
        } else {
          const currentIndex = books.findIndex(b => b.name === book);
          if (currentIndex < books.length - 1) {
            bibleService.getChapter(version.id, books[currentIndex + 1].name, 1);
          }
        }
      }
    };
    fetchChapter();
  }, [version, book, chapter, isInitializing]);

  const handleNextChapter = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    if (currentBookData && chapter < currentBookData.chapters) {
      setChapter(prev => prev + 1);
    } else {
      const currentIndex = books.findIndex(b => b.name === book);
      if (currentIndex < books.length - 1) {
        const nextBook = books[currentIndex + 1];
        setBook(nextBook.name);
        setCurrentBookData(nextBook);
        setChapter(1);
      }
    }
  };

  const handlePrevChapter = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    if (chapter > 1) {
      setChapter(prev => prev - 1);
    } else {
      const currentIndex = books.findIndex(b => b.name === book);
      if (currentIndex > 0) {
        const prevBook = books[currentIndex - 1];
        setBook(prevBook.name);
        setCurrentBookData(prevBook);
        setChapter(prevBook.chapters);
      }
    }
  };

  const handleVersionSelect = async (v: BibleVersion) => {
    setVersion(v);
    setShowVersionMenu(false);
    const availableBooks = await bibleService.getBooks(v.id);
    setBooks(availableBooks);
  };

  const handleBookChapterSelect = (selectedBookName: string, selectedChapter: number) => {
    const selectedBookData = books.find(b => b.name === selectedBookName);
    if (selectedBookData) {
      setBook(selectedBookName);
      setCurrentBookData(selectedBookData);
      setChapter(selectedChapter);
      setShowBookModal(false);
    }
  };

  const handleVersePress = (verseNum: number) => {
    setSelectedVerses(prev => {
      if (prev.includes(verseNum)) {
        return prev.filter(v => v !== verseNum);
      } else {
        return [...prev, verseNum].sort((a, b) => a - b);
      }
    });
  };

  const handleHighlight = async (color: string) => {
    if (selectedVerses.length === 0) return;

    // Optimistic Update
    const newHighlightsToAdd = selectedVerses.map(v => ({
      version_id: version.id,
      book,
      chapter,
      verse: v,
      color
    }));

    setHighlights(prev => {
      const filtered = prev.filter(h => !selectedVerses.includes(h.verse));
      return [...filtered, ...newHighlightsToAdd];
    });

    try {
      await Promise.all(selectedVerses.map(v =>
        bibleService.saveHighlight({
          version_id: version.id,
          book,
          chapter,
          verse: v,
          color
        })
      ));

      // Secondary fetch to ensure consistency with backend (IDs etc)
      const freshHighlights = await bibleService.getHighlightsForChapter(version.id, book, chapter);
      setHighlights(freshHighlights);
    } catch (err) {
      console.error('Highlight error:', err);
    }
  };

  const handleRemoveHighlight = async () => {
    if (selectedVerses.length === 0) return;

    const versesToRemove = [...selectedVerses];

    // Optimistic Update
    setHighlights(prev => prev.filter(h => !versesToRemove.includes(h.verse)));

    try {
      await Promise.all(versesToRemove.map(v =>
        bibleService.removeHighlight(version.id, book, chapter, v)
      ));

      // Final sync
      const freshHighlights = await bibleService.getHighlightsForChapter(version.id, book, chapter);
      setHighlights(freshHighlights);
    } catch (err) {
      console.error('Remove highlight error:', err);
    }
  };
  const handleBookmark = async () => {
    if (selectedVerses.length === 0) return;

    const versesToToggle = [...selectedVerses];
    const anyUnbookmarked = versesToToggle.some(v => !bookmarks.some(b => b.verse === v));
    const targetAction = anyUnbookmarked ? 'add' : 'remove';

    console.log('[BOOKMARK] Action:', targetAction, 'Verses:', versesToToggle);

    // 1. Optimistic Update
    setBookmarks(prev => {
      if (targetAction === 'add') {
        const newOnes = versesToToggle
          .filter(v => !prev.some(b => b.verse === v))
          .map(v => ({
            version_id: version.id,
            book,
            chapter,
            verse: v,
            text: bibleData?.verses[v.toString()] || ''
          }));
        return [...prev, ...newOnes];
      } else {
        return prev.filter(b => !versesToToggle.includes(b.verse));
      }
    });

    try {
      if (targetAction === 'add') {
        const versesToSave = versesToToggle.filter(v => !bookmarks.some(b => b.verse === v));
        if (versesToSave.length > 0) {
          console.log('[BOOKMARK] Saving to server:', versesToSave);
          await Promise.all(versesToSave.map(v =>
            bibleService.saveBookmark({
              version_id: version.id,
              book,
              chapter,
              verse: v,
              text: bibleData?.verses[v.toString()] || ''
            })
          ));
        }
      } else {
        console.log('[BOOKMARK] Removing from server:', versesToToggle);
        await Promise.all(versesToToggle.map(v =>
          bibleService.removeBookmark(version.id, book, chapter, v)
        ));
      }

      // 2. Sync with DB
      const freshBookmarks = await bibleService.getBookmarksForChapter(version.id, book, chapter);
      console.log('[BOOKMARK] Sync result:', freshBookmarks?.length || 0, 'bookmarks');

      setBookmarks(freshBookmarks || []); // Sync with server result
      console.log('[BOOKMARK] Sync success, count:', (freshBookmarks || []).length);
    } catch (err) {
      console.error('[BOOKMARK] Operation failed:', err);
      Alert.alert('Bookmark Error', 'We could not sync your bookmark to the cloud. Please check your connection.');
      // Revert to whatever is really on the server
      const fresh = await bibleService.getBookmarksForChapter(version.id, book, chapter);
      if (fresh) setBookmarks(fresh);
    }
  };

  const handleShare = async () => {
    if (selectedVerses.length === 0 || !bibleData) return;

    const sorted = [...selectedVerses].sort((a, b) => a - b);
    let reference = '';
    let text = '';

    if (sorted.length === 1) {
      reference = `${book} ${chapter}:${sorted[0]}`;
      text = bibleData.verses[sorted[0].toString()];
    } else {
      const isContiguous = sorted.every((v, i) => i === 0 || v === sorted[i - 1] + 1);
      if (isContiguous) {
        reference = `${book} ${chapter}:${sorted[0]}-${sorted[sorted.length - 1]}`;
      } else {
        reference = `${book} ${chapter}:${sorted.join(', ')}`;
      }
      text = sorted.map(v => `${v}. ${bibleData.verses[v.toString()]}`).join('\n');
    }

    setShareText(text);
    setShareReference(reference);
    setShowShareModal(true);
  };

  const handleComment = () => {
    if (selectedVerses.length === 0 || !onNavigateNote) return;

    const sorted = [...selectedVerses].sort((a, b) => a - b);
    let reference = '';

    if (sorted.length === 1) {
      reference = `${book} ${chapter}:${sorted[0]}`;
    } else {
      // Check if contiguous
      const isContiguous = sorted.every((v, i) => i === 0 || v === sorted[i - 1] + 1);
      if (isContiguous) {
        reference = `${book} ${chapter}:${sorted[0]}-${sorted[sorted.length - 1]}`;
      } else {
        reference = `${book} ${chapter}:${sorted.join(', ')}`;
      }
    }

    onNavigateNote(reference);
    setSelectedVerses([]);
  };

  return (
    <View style={styles.container}>
      <BibleHeader
        book={book}
        chapter={chapter}
        shortVersion={version.short_name}
        onOpenBookSelector={() => setShowBookModal(true)}
        onOpenVersionSelector={() => setShowVersionMenu(true)}
        onToggleFontMenu={() => setShowFontMenu(!showFontMenu)}
        onOpenSearch={() => setShowSearchModal(true)}
        onOpenOffline={handleOfflinePress}
        offlineReady={offlineReady}
        offlineBusy={offlineBusy}
      />

      {origin && onBackToOrigin && (
        <TouchableOpacity
          style={styles.originBanner}
          onPress={onBackToOrigin}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={`Back to sermon ${origin.sermonTitle}`}
        >
          <View style={styles.originIcon}>
            <IconArrowLeft size={16} color={colors.onAccent} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.originEyebrow}>Preached in</Text>
            <Text style={styles.originTitle} numberOfLines={1}>{origin.sermonTitle}</Text>
          </View>
          <Text style={styles.originAction}>Back to sermon</Text>
        </TouchableOpacity>
      )}

      <BibleSearchModal
        visible={showSearchModal}
        currentVersion={version.name}
        onSelectVerse={(b, c, v) => {
          setBook(b);
          setChapter(c);
          setSelectedVerses([v]);
          setShowSearchModal(false);
        }}
        onClose={() => setShowSearchModal(false)}
      />

      <FontSettingsMenu
        visible={showFontMenu}
        fontSize={fontSize}
        onUpdateFontSize={setFontSize}
      />

      <VersionSelector
        visible={showVersionMenu}
        versions={versions}
        currentVersionId={version.id}
        onSelect={handleVersionSelect}
        onClose={() => setShowVersionMenu(false)}
      />

      <BookChapterSelector
        visible={showBookModal}
        books={books}
        currentBook={book}
        currentChapter={chapter}
        onSelectChapter={handleBookChapterSelect}
        onClose={() => setShowBookModal(false)}
      />

      <ReaderView
        loading={loading}
        book={book}
        chapter={chapter}
        bibleData={bibleData}
        fontSize={fontSize}
        highlights={highlights}
        bookmarks={bookmarks}
        selectedVerses={selectedVerses}
        onVersePress={handleVersePress}
        targetVerse={targetVerse}
      />

      <HighlightMenu
        visible={selectedVerses.length > 0}
        isBookmarked={selectedVerses.length > 0 && selectedVerses.some(v => bookmarks.some(b => b.verse === v))}
        onSelectColor={handleHighlight}
        onBookmark={handleBookmark}
        onComment={handleComment}
        onShare={handleShare}
        onRemove={handleRemoveHighlight}
        onClose={() => setSelectedVerses([])}
      />

      <FloatingControls
        onPrev={handlePrevChapter}
        onNext={handleNextChapter}
        isPro={isPro}
      />

      {/* Note Floating Action Button - Moved to Top Right */}
      {selectedVerses.length === 0 && onNavigateNote && (
        <TouchableOpacity
          style={[styles.noteFab, origin && styles.noteFabBelowBanner]}
          onPress={() => {
            if (Platform.OS !== 'web') {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }
            onNavigateNote();
          }}
          activeOpacity={0.8}
        >
          <IconNote size={24} color="#F4EFE8" />
        </TouchableOpacity>
      )}
      <BibleShareModal
        visible={showShareModal}
        onClose={() => {
          setShowShareModal(false);
          setSelectedVerses([]);
        }}
        text={shareText}
        reference={shareReference}
        version={version.short_name}
      />

      <OfflineSetupProgress
        visible={offlineVisible}
        steps={offlineSteps}
        onRetry={() => {
          setOfflineVisible(true);
          startOfflineSetup();
        }}
        onClose={() => {
          setOfflineVisible(false);
        }}
      />

      {offlineBusy && (
        <View style={styles.offlineBanner}>
          <View style={styles.offlineBannerText}>
            <Text style={styles.offlineBannerTitle}>Offline download running</Text>
            <Text style={styles.offlineBannerSubtitle}>
              {offlinePercent ? `${offlinePercent}% complete` : offlineLabel}
            </Text>
          </View>
          <TouchableOpacity onPress={() => setOfflineVisible(true)} style={styles.offlineBannerButton}>
            <Text style={styles.offlineBannerButtonText}>View</Text>
          </TouchableOpacity>
        </View>
      )}

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  originBanner: {
    marginHorizontal: 20,
    marginTop: 8,
    borderRadius: 18,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  originIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  originEyebrow: { fontSize: 12, color: colors.muted, fontFamily: fonts.sans },
  originTitle: { fontSize: 14, fontWeight: '500', color: colors.text, fontFamily: fonts.sans },
  originAction: { fontSize: 13, fontWeight: '600', color: colors.accent, fontFamily: fonts.sans },
  noteFab: {
    position: 'absolute',
    top: 100,
    right: 20,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(232, 80, 58, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    zIndex: 10,
  },
  // Keeps the note button clear of the "Preached in" banner.
  noteFabBelowBanner: {
    top: 150,
  },
  offlineBanner: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 110,
    backgroundColor: '#161412',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  offlineBannerText: {
    flex: 1,
    marginRight: 12,
  },
  offlineBannerTitle: {
    color: '#F4EFE8',
    fontSize: 13,
    fontWeight: '700',
  },
  offlineBannerSubtitle: {
    color: '#A39B91',
    fontSize: 12,
    marginTop: 2,
  },
  offlineBannerButton: {
    backgroundColor: '#E8503A',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  offlineBannerButtonText: {
    color: '#F4EFE8',
    fontSize: 12,
    fontWeight: '700',
  },
});

export default BibleScreen;
