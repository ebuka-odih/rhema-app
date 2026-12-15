import * as SecureStore from 'expo-secure-store';
import { useState, useEffect } from 'react';
import { API_BASE_URL } from './apiConfig';

const AUTH_TOKEN_KEY = 'auth_token';
const USER_DATA_KEY = 'user_data';

export const authService = {
    async setToken(token: string) {
        await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
    },

    async getToken() {
        return await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
    },

    async setUser(user: any) {
        await SecureStore.setItemAsync(USER_DATA_KEY, JSON.stringify(user));
    },

    async getUser() {
        const user = await SecureStore.getItemAsync(USER_DATA_KEY);
        return user ? JSON.parse(user) : null;
    },

    async clearAuth() {
        await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
        await SecureStore.deleteItemAsync(USER_DATA_KEY);
    },

    async appleLogin(payload: { identityToken: string; fullName?: string; email?: string }) {
        try {
            const response = await fetch(`${API_BASE_URL}auth/apple`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({
                    identity_token: payload.identityToken,
                    full_name: payload.fullName,
                    email: payload.email,
                }),
            });
            const text = await response.text();

            if (!response.ok) {
                let message = 'Apple login failed';
                try {
                    const data = JSON.parse(text);
                    message = data.message || message;
                } catch (e) {
                    console.error('Failed to parse error JSON:', text.substring(0, 100));
                }
                throw new Error(message);
            }

            const data = JSON.parse(text);
            await this.setToken(data.access_token);
            await this.setUser(data.user);
            notifyListeners({ user: data.user });
            return { data, error: null };
        } catch (error: any) {
            return { data: null, error };
        }
    },

    /** Emails a one-time sign-in link and 6-digit code. Returns retryAfter (seconds) when asked too soon. */
    async requestMagicLink(email: string): Promise<{ error: Error | null; retryAfter?: number }> {
        try {
            const response = await fetch(`${API_BASE_URL}auth/magic-link`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({ email: email.trim() }),
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                return {
                    error: new Error(data.message || 'Could not send the sign-in link'),
                    retryAfter: typeof data.retry_after === 'number' ? data.retry_after : undefined,
                };
            }
            return { error: null };
        } catch (error: any) {
            return { error: new Error('No connection. Check your internet and try again.') };
        }
    },

    /** Signs in with the emailed code ({email, code}) or the link's token ({token}). */
    async verifyMagicLink(payload: { email: string; code: string } | { token: string }) {
        try {
            const response = await fetch(`${API_BASE_URL}auth/magic-link/verify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify(payload),
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(data.message || 'That link or code is invalid or has expired.');
            }
            await this.setToken(data.access_token);
            await this.setUser(data.user);
            notifyListeners({ user: data.user });
            return { data, error: null };
        } catch (error: any) {
            // fetch() throws TypeError when offline; don't show "Failed to fetch".
            if (error instanceof TypeError) {
                return { data: null, error: new Error('No connection. Check your internet and try again.') };
            }
            return { data: null, error };
        }
    },

    /** Revokes every session for this account on the server, then signs out here. */
    async logoutAll() {
        const token = await this.getToken();
        const response = await fetch(`${API_BASE_URL}logout-all`, {
            method: 'POST',
            headers: { 'Accept': 'application/json', 'Authorization': `Bearer ${token}` },
        });
        if (!response.ok) throw new Error('Could not sign out of other devices. Try again.');
        await this.clearAuth();
        notifyListeners(null);
    },

    async logout() {
        const token = await this.getToken();
        try {
            await fetch(`${API_BASE_URL}logout`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
            });
        } catch (e) {
            console.error('Logout error:', e);
        } finally {
            await this.clearAuth();
            notifyListeners(null);
        }
    },

    async fetchMe() {
        const token = await this.getToken();
        if (!token) return null;

        try {
            const response = await fetch(`${API_BASE_URL}user`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                },
            });
            const text = await response.text();

            if (response.ok) {
                try {
                    const user = JSON.parse(text);
                    await this.setUser(user);
                    notifyListeners({ user });
                    return user;
                } catch (e) {
                    console.error('fetchMe parse error:', text.substring(0, 100));
                }
            }
            if (response.status === 401) {
                await this.clearAuth();
                notifyListeners(null);
            }
        } catch (e) {
            console.error('Fetch user error:', e);
        }
        return null;
    },

    async deleteAccount() {
        const token = await this.getToken();
        try {
            const response = await fetch(`${API_BASE_URL}user`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                },
            });

            if (!response.ok) {
                const data = await response.json().catch(() => null);
                throw new Error(data?.message || 'Failed to delete account');
            }

            await this.clearAuth();
            notifyListeners(null);
            return { data: true, error: null };
        } catch (error: any) {
            return { data: null, error };
        }
    },

    async syncIosReceipt(receipt: string, productId: string) {
        const token = await this.getToken();
        try {
            const response = await fetch(`${API_BASE_URL}iap/ios/receipt`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ receipt, product_id: productId }),
            });

            const data = await response.json().catch(() => null);
            if (!response.ok) {
                throw new Error(data?.message || 'Receipt validation failed');
            }

            await this.fetchMe();
            return { data, error: null };
        } catch (error: any) {
            return { data: null, error };
        }
    },

    async updateUser(data: any) {
        const token = await this.getToken();
        try {
            const response = await fetch(`${API_BASE_URL}user`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                },
                body: JSON.stringify(data),
            });
            const result = await response.json();
            if (response.ok) {
                await this.setUser(result.user);
                return { data: result.user, error: null };
            }
            throw new Error(result.message || 'Update failed');
        } catch (error: any) {
            return { data: null, error };
        }
    },
};

// Simple pub/sub for session changes
const listeners = new Set<(session: any) => void>();
const notifyListeners = (session: any) => listeners.forEach(l => l(session));

// Hook to mimic better-auth useSession
export const useSession = () => {
    const [data, setData] = useState<any>(null);
    const [isPending, setIsPending] = useState(true);

    useEffect(() => {
        let isMounted = true;

        const checkSession = async () => {
            const user = await authService.getUser();
            if (isMounted) {
                setData(user ? { user } : null);
                setIsPending(false);
            }

            if (user) {
                authService.fetchMe().then(refreshedUser => {
                    if (isMounted && refreshedUser) setData({ user: refreshedUser });
                });
            }
        };

        const handleUpdate = (session: any) => {
            if (isMounted) setData(session);
        };

        listeners.add(handleUpdate);
        checkSession();

        return () => {
            isMounted = false;
            listeners.delete(handleUpdate);
        };
    }, []);

    return { data, isPending };
};

// Mimic better-auth structure for compatibility in screens
export const signIn = {
    apple: (payload: { identityToken: string; fullName?: string; email?: string }) => authService.appleLogin(payload),
    magicLink: (email: string) => authService.requestMagicLink(email),
    verifyMagicLink: (payload: { email: string; code: string } | { token: string }) => authService.verifyMagicLink(payload),
};


export const signOut = () => authService.logout();
