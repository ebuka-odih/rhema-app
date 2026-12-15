import { useEffect, useRef, useState } from 'react';
import * as Linking from 'expo-linking';
import { signIn } from '../services/auth';

/** Pulls the token out of wordflow://auth/magic?token=… (or a web URL /auth/magic?token=…). */
export const magicTokenFromUrl = (url: string | null | undefined): string | null => {
    if (!url) return null;
    const match = url.match(/auth\/magic\/?\?(?:[^#]*&)?token=([^&#]+)/);
    return match ? decodeURIComponent(match[1]) : null;
};

/**
 * Signs the user in when the app is opened from the emailed sign-in link.
 * Ignored when someone is already signed in, so a stray link never switches accounts.
 */
export const useMagicLink = (isSignedIn: boolean, onAuthenticated: () => void) => {
    const [verifying, setVerifying] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const handled = useRef(new Set<string>());
    const signedInRef = useRef(isSignedIn);
    signedInRef.current = isSignedIn;
    const onAuthenticatedRef = useRef(onAuthenticated);
    onAuthenticatedRef.current = onAuthenticated;

    useEffect(() => {
        const handle = async (url: string | null) => {
            const token = magicTokenFromUrl(url);
            if (!token || handled.current.has(token) || signedInRef.current) return;
            handled.current.add(token);

            setError(null);
            setVerifying(true);
            const { error: err } = await signIn.verifyMagicLink({ token });
            setVerifying(false);
            if (err) setError(err.message || 'That sign-in link is invalid or has expired.');
            else onAuthenticatedRef.current();
        };

        Linking.getInitialURL().then(handle).catch(() => {});
        const sub = Linking.addEventListener('url', ({ url }) => handle(url));
        return () => sub.remove();
    }, []);

    return { verifying, error, clearError: () => setError(null) };
};
