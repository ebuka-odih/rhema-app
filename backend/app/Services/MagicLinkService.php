<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * Passwordless sign-in: one emailed link + 6-digit code per request.
 *
 * Both are single-use, expire after TTL_MINUTES, and the code locks after
 * MAX_ATTEMPTS wrong guesses. Only hashes are stored (in the cache store),
 * keyed by a hash of the email, so nothing usable sits at rest.
 */
class MagicLinkService
{
    public const TTL_MINUTES = 15;
    public const MAX_ATTEMPTS = 5;
    public const RESEND_COOLDOWN_SECONDS = 60;

    /** @return array{token: string, code: string}|null null while the resend cooldown is active */
    public function issue(string $email): ?array
    {
        $email = $this->normalize($email);
        $key = $this->emailKey($email);

        $existing = Cache::get($key);
        if ($existing && now()->timestamp - $existing['issued_at'] < self::RESEND_COOLDOWN_SECONDS) {
            return null;
        }
        // A new request replaces the old link and code.
        if ($existing) {
            Cache::forget($this->tokenKey($existing['token_hash']));
        }

        $token = Str::random(48);
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $tokenHash = hash('sha256', $token);
        $ttl = now()->addMinutes(self::TTL_MINUTES);

        Cache::put($key, [
            'token_hash' => $tokenHash,
            'code_hash' => Hash::make($code),
            'attempts' => 0,
            'issued_at' => now()->timestamp,
        ], $ttl);
        Cache::put($this->tokenKey($tokenHash), $email, $ttl);

        return ['token' => $token, 'code' => $code];
    }

    public function secondsUntilResend(string $email): int
    {
        $existing = Cache::get($this->emailKey($this->normalize($email)));
        if (! $existing) return 0;
        return max(0, self::RESEND_COOLDOWN_SECONDS - (now()->timestamp - $existing['issued_at']));
    }

    /** Returns the verified email, or null. Consumes the link on success. */
    public function consumeCode(string $email, string $code): ?string
    {
        $email = $this->normalize($email);
        $key = $this->emailKey($email);
        $record = Cache::get($key);
        if (! $record || $record['attempts'] >= self::MAX_ATTEMPTS) {
            return null;
        }

        if (! Hash::check($code, $record['code_hash'])) {
            $record['attempts']++;
            // Keep the original expiry: store with the time it has left.
            $left = self::TTL_MINUTES * 60 - (now()->timestamp - $record['issued_at']);
            if ($left > 0) Cache::put($key, $record, $left);
            return null;
        }

        $this->forget($email, $record);
        return $email;
    }

    /** Returns the verified email, or null. Consumes the link on success. */
    public function consumeToken(string $token): ?string
    {
        $tokenHash = hash('sha256', $token);
        $email = Cache::get($this->tokenKey($tokenHash));
        if (! $email) return null;

        $record = Cache::get($this->emailKey($email));
        if (! $record || ! hash_equals($record['token_hash'], $tokenHash)) {
            Cache::forget($this->tokenKey($tokenHash));
            return null;
        }

        $this->forget($email, $record);
        return $email;
    }

    private function forget(string $email, array $record): void
    {
        Cache::forget($this->emailKey($email));
        Cache::forget($this->tokenKey($record['token_hash']));
    }

    private function normalize(string $email): string
    {
        return Str::lower(trim($email));
    }

    private function emailKey(string $email): string
    {
        return 'magic_link:email:' . hash('sha256', $email);
    }

    private function tokenKey(string $tokenHash): string
    {
        return 'magic_link:token:' . $tokenHash;
    }
}
