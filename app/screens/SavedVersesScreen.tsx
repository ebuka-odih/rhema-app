import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { SettingsHeader } from '../components/settings/SettingsHeader';
import { IconBible, IconTrash } from '../components/Icons';
import { bibleService } from '../services/bibleService';
import { BibleBookmark } from '../types';
import { colors, fonts } from '../theme/tokens';

interface SavedVersesScreenProps {
  onBack: () => void;
  onOpenVerse: (book: string, chapter: number, verse: number) => void;
}

const newestFirst = (a: BibleBookmark, b: BibleBookmark) =>
  (b.created_at || '').localeCompare(a.created_at || '');

/** Verses bookmarked in the Bible reader. Tap to open the chapter; the bin removes one. */
const SavedVersesScreen: React.FC<SavedVersesScreenProps> = ({ onBack, onOpenVerse }) => {
  const [verses, setVerses] = useState<BibleBookmark[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const list = await bibleService.getBookmarks();
    setVerses([...(list || [])].sort(newestFirst));
  }, []);

  useEffect(() => { load(); }, [load]);

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const remove = async (item: BibleBookmark) => {
    // Remove at once; the service queues the server delete if offline.
    setVerses((prev) => prev?.filter((v) => !(v.book === item.book && v.chapter === item.chapter && v.verse === item.verse)) ?? null);
    await bibleService.removeBookmark(item.version_id, item.book, item.chapter, item.verse);
  };

  const renderItem = ({ item }: { item: BibleBookmark }) => (
    <View style={styles.row}>
      <TouchableOpacity
        style={styles.rowMain}
        onPress={() => onOpenVerse(item.book, item.chapter, item.verse)}
        accessibilityRole="button"
        accessibilityLabel={`Open ${item.book} ${item.chapter}:${item.verse}`}
      >
        <Text style={styles.reference}>{item.book} {item.chapter}:{item.verse}</Text>
        {!!item.text && <Text style={styles.text} numberOfLines={3}>{item.text}</Text>}
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.remove}
        onPress={() => remove(item)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${item.book} ${item.chapter}:${item.verse}`}
      >
        <IconTrash size={18} color={colors.faint} />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <SettingsHeader title="Saved verses" onBack={onBack} />
      {verses === null ? (
        <View style={styles.center}><ActivityIndicator color={colors.accent} /></View>
      ) : (
        <FlatList
          data={verses}
          keyExtractor={(v) => `${v.book}:${v.chapter}:${v.verse}`}
          renderItem={renderItem}
          contentContainerStyle={verses.length ? styles.list : styles.emptyWrap}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIcon}><IconBible size={22} color={colors.scripture} /></View>
              <Text style={styles.emptyTitle}>No saved verses yet</Text>
              <Text style={styles.emptyText}>In the Bible, tap a verse and choose Bookmark. It will show up here.</Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { paddingHorizontal: 20, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 18, gap: 12 },
  rowMain: { flex: 1 },
  reference: { color: colors.scripture, fontSize: 13, fontWeight: '600', letterSpacing: 0.5, fontFamily: fonts.sans, marginBottom: 6 },
  text: { color: colors.text, fontSize: 18, lineHeight: 26, fontFamily: fonts.serif },
  remove: { paddingTop: 2, paddingLeft: 4 },
  separator: { height: 1, backgroundColor: colors.lineSoft },
  emptyWrap: { flexGrow: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40, paddingBottom: 80 },
  emptyIcon: {
    width: 52, height: 52, borderRadius: 26, backgroundColor: colors.scriptureBg,
    alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  emptyTitle: { color: colors.text, fontSize: 22, fontFamily: fonts.serif, marginBottom: 8 },
  emptyText: { color: colors.muted, fontSize: 15, lineHeight: 22, textAlign: 'center', fontFamily: fonts.sans },
});

export default SavedVersesScreen;
