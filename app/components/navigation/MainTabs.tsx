import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Tab } from '../../types';
import { colors } from '../../theme/tokens';
import { TabBar } from './TabBar';
import { useRecording } from '../../context/RecordingContext';
import { GlobalRecordingBar } from '../sermons/GlobalRecordingBar';
import { notificationService } from '../../services/notificationService';

import HomeScreen from '../../screens/HomeScreen';
import RecordScreen from '../../screens/RecordScreen';
import BibleScreen, { BibleOrigin } from '../../screens/BibleScreen';
import MoreScreen from '../../screens/MoreScreen';

interface BibleNavState {
    book?: string;
    chapter?: number;
    verse?: number;
    origin?: BibleOrigin;
}

interface MainTabsProps {
    /** Bump to force the Home tab (e.g. from a notification tap). */
    homeSignal?: number;
}

/**
 * Shared tab shell for native (App.native.tsx) and web (App.tsx).
 * Sermons are the primary job: the centre button always starts a recording,
 * the Bible is reached from scripture references or its own tab.
 */
export const MainTabs: React.FC<MainTabsProps> = ({ homeSignal }) => {
    const { isRecording } = useRecording();
    const [activeTab, setActiveTab] = useState<Tab>(Tab.HOME);
    const [listRequested, setListRequested] = useState(false);
    const [moreEntryView, setMoreEntryView] = useState<'SUBSCRIPTION' | null>(null);
    const [bibleNav, setBibleNav] = useState<BibleNavState>({});

    // One-shot requests into the sermon screen; it clears them once handled.
    const [recordRequested, setRecordRequested] = useState(false);
    const [openSermonId, setOpenSermonId] = useState<string | undefined>(undefined);

    React.useEffect(() => {
        if (homeSignal) setActiveTab(Tab.HOME);
    }, [homeSignal]);

    // Prayer and fasting were removed from the app: stop any reminders an older version scheduled.
    React.useEffect(() => {
        notificationService.syncPrayerReminders([]).catch(() => {});
        notificationService.cancelFastingReminder().catch(() => {});
    }, []);

    const startRecording = () => {
        setActiveTab(Tab.RECORD);
        setRecordRequested(true);
    };

    const openSermonById = (id: string) => {
        setActiveTab(Tab.RECORD);
        setOpenSermonId(id);
    };

    const goToBible = (book: string, chapter: number, verse?: number, origin?: BibleOrigin) => {
        setBibleNav({ book, chapter, verse, origin });
        setActiveTab(Tab.BIBLE);
    };

    const renderScreen = () => {
        switch (activeTab) {
            case Tab.RECORD:
                return (
                    <RecordScreen
                        recordRequested={recordRequested}
                        onRecordRequestHandled={() => setRecordRequested(false)}
                        listRequested={listRequested}
                        onListRequestHandled={() => setListRequested(false)}
                        openSermonId={openSermonId}
                        onOpenSermonHandled={() => setOpenSermonId(undefined)}
                        onNavigateToBible={(book, chapter, verse, origin) => goToBible(book, chapter, verse, origin)}
                        onNavigateToSubscription={() => {
                            setMoreEntryView('SUBSCRIPTION');
                            setActiveTab(Tab.MORE);
                        }}
                    />
                );
            case Tab.BIBLE:
                return (
                    <BibleScreen
                        initialBook={bibleNav.book}
                        initialChapter={bibleNav.chapter}
                        initialVerse={bibleNav.verse}
                        origin={bibleNav.origin}
                        onBackToOrigin={bibleNav.origin ? () => {
                            const id = bibleNav.origin?.sermonId;
                            setBibleNav((s) => ({ ...s, origin: undefined }));
                            if (id) openSermonById(id);
                        } : undefined}
                    />
                );
            case Tab.MORE:
                return (
                    <MoreScreen
                        entryView={moreEntryView}
                        onEntryViewHandled={() => setMoreEntryView(null)}
                        onOpenVerse={(book, chapter, verse) => goToBible(book, chapter, verse)}
                    />
                );
            case Tab.HOME:
            default:
                return (
                    <HomeScreen
                        onNavigate={(screen) => setActiveTab(screen as Tab)}
                        onStartRecording={startRecording}
                        onOpenSermon={openSermonById}
                        onOpenBible={(book, chapter, verse) => goToBible(book, chapter, verse)}
                    />
                );
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.content}>{renderScreen()}</View>

            {activeTab !== Tab.RECORD && (
                <GlobalRecordingBar onPress={() => setActiveTab(Tab.RECORD)} />
            )}

            <TabBar
                activeTab={activeTab}
                isRecording={isRecording}
                onTabPress={(tab) => {
                    if (tab === Tab.MORE) setMoreEntryView(null);
                    if (tab === Tab.BIBLE) setBibleNav((s) => ({ ...s, origin: undefined }));
                    // Tapping Sermons while already there returns to the list.
                    if (tab === Tab.RECORD && activeTab === Tab.RECORD) setListRequested(true);
                    setActiveTab(tab);
                }}
                onRecordPress={() => (isRecording ? setActiveTab(Tab.RECORD) : startRecording())}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.bg,
    },
    content: {
        flex: 1,
    },
});
