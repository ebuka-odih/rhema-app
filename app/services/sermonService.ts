import { authService } from './auth';
import { API_BASE_URL } from './apiConfig';
import { Sermon } from '../types/sermon';

export const formatDuration = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

/** Maps one API sermon row to the app's Sermon shape (same mapping RecordScreen has always used). */
export const mapSermon = (s: any): Sermon => ({
    id: s.id.toString(),
    title: s.title,
    date: new Date(s.created_at).toLocaleDateString(),
    createdAt: s.created_at,
    duration: s.duration_seconds ? formatDuration(s.duration_seconds) : '0:00',
    transcription: s.transcription,
    summary: s.summary,
    status: s.status,
});

/** GET /sermons — returns [] on failure so callers can render an empty state. */
export const fetchSermons = async (): Promise<Sermon[]> => {
    const token = await authService.getToken();
    const response = await fetch(`${API_BASE_URL}sermons`, {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
        },
    });
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data) ? data.map(mapSermon) : [];
};

export interface SermonQA {
    question: string;
    answer: string;
}

/** POST /sermons/{id}/ask — answers from the sermon's transcript. Throws with a user-facing message. */
export const askSermon = async (sermonId: string, question: string, history: SermonQA[]): Promise<string> => {
    const token = await authService.getToken();
    let response: Response;
    try {
        response = await fetch(`${API_BASE_URL}sermons/${sermonId}/ask`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ question, history: history.slice(-6) }),
        });
    } catch {
        throw new Error('No connection. Check your internet and try again.');
    }
    const data = await response.json().catch(() => ({}));
    if (response.status === 429) throw new Error('Too many questions at once. Wait a minute and try again.');
    if (!response.ok || typeof data.answer !== 'string') {
        throw new Error(data.message || 'Could not get an answer right now. Please try again.');
    }
    return data.answer;
};

// ---------- Presentation helpers (no network) ----------

const REFERENCE_REGEX = /\b(?:[123]\s)?[A-Z][a-z]+\.?\s\d+(?::\d+(?:-\d+)?)?\b/g;

/** Scripture references found in a sermon's summary and transcript, de-duplicated, in order. */
export const extractReferences = (sermon: Pick<Sermon, 'summary' | 'transcription'>): string[] => {
    const text = `${sermon.summary || ''}\n${sermon.transcription || ''}`;
    const seen = new Set<string>();
    const out: string[] = [];
    for (const m of text.match(REFERENCE_REGEX) || []) {
        const ref = m.replace(/\.$/, '').trim();
        // Only keep chapter:verse forms to avoid matching phrases like "Chapter 3".
        if (!/\d+:\d+/.test(ref)) continue;
        if (!seen.has(ref)) {
            seen.add(ref);
            out.push(ref);
        }
    }
    return out;
};

/** Bulleted / numbered lines from the AI summary, cleaned of markdown, used as "key points". */
export const extractKeyPoints = (summary?: string, max = 3): string[] => {
    if (!summary) return [];
    const points = summary
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => /^([-*•]|\d+[.)])\s+/.test(l))
        .map((l) => l.replace(/^([-*•]|\d+[.)])\s+/, '').replace(/\*\*/g, '').trim())
        .filter(Boolean);
    return points.slice(0, max);
};

/** First plain paragraph of the summary (no bullets / headings), for a short overview. */
export const extractOverview = (summary?: string): string => {
    if (!summary) return '';
    const para = summary
        .split('\n')
        .map((l) => l.trim())
        .find((l) => l.length > 40 && !/^([-*•#]|\d+[.)])/.test(l));
    return (para || '').replace(/\*\*/g, '');
};

/** Splits "Isaiah 40:31" → { book, chapter, verse }. */
export const parseReference = (ref: string) => {
    const m = ref.match(/^(.+?)\s+(\d+)(?::(\d+))?/);
    if (!m) return null;
    return { book: m[1], chapter: parseInt(m[2], 10), verse: m[3] ? parseInt(m[3], 10) : undefined };
};

export const sermonDateParts = (sermon: Sermon) => {
    const d = sermon.createdAt ? new Date(sermon.createdAt) : new Date(sermon.date);
    if (isNaN(d.getTime())) return { mon: '', day: '', long: sermon.date, monthKey: '' };
    return {
        mon: d.toLocaleDateString(undefined, { month: 'short' }).toUpperCase(),
        day: String(d.getDate()),
        long: d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' }),
        monthKey: d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
    };
};
