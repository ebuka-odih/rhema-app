/** Choices made during onboarding, stored on the device. */
export const PREFERENCES_KEY = 'rhema.preferences';

export interface RhemaPreferences {
    church?: string;
    speaker?: string;
    /** Short name, e.g. "KJV"; the Bible opens in it when the server offers it. */
    translation?: string;
}
