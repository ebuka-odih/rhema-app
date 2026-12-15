<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Notifications\MagicLinkSignIn;
use App\Services\MagicLinkService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;

/**
 * Passwordless email sign-in. Works for new and existing accounts:
 * the account is created the first time an email is verified.
 */
class MagicLinkController extends Controller
{
    public function __construct(private readonly MagicLinkService $links) {}

    /** POST /api/auth/magic-link {email} */
    public function send(Request $request)
    {
        $data = $request->validate(['email' => 'required|email:rfc|max:255']);
        $email = Str::lower(trim($data['email']));

        $issued = $this->links->issue($email);
        if (! $issued) {
            $wait = $this->links->secondsUntilResend($email);
            return response()->json([
                'message' => "Please wait {$wait} seconds before asking for another link.",
                'retry_after' => $wait,
            ], 429);
        }

        // Opens a small page that hands the token to the app; it does not sign in by itself,
        // so email link scanners that pre-open links can't use it up.
        $url = url('/auth/magic') . '?token=' . urlencode($issued['token']);
        Notification::route('mail', $email)->notify(new MagicLinkSignIn($url, $issued['code']));

        return response()->json([
            'message' => 'Check your email for a sign-in link.',
            'expires_in' => MagicLinkService::TTL_MINUTES * 60,
        ]);
    }

    /** POST /api/auth/magic-link/verify {email, code} or {token} */
    public function verify(Request $request)
    {
        $data = $request->validate([
            'token' => 'required_without:code|nullable|string|max:255',
            'email' => 'required_with:code|nullable|email:rfc|max:255',
            'code' => 'required_without:token|nullable|digits:6',
            'name' => 'nullable|string|max:255',
        ]);

        $email = ! empty($data['token'])
            ? $this->links->consumeToken($data['token'])
            : $this->links->consumeCode($data['email'], $data['code']);

        if (! $email) {
            return response()->json(['message' => 'That link or code is invalid or has expired.'], 422);
        }

        $user = User::whereRaw('LOWER(email) = ?', [$email])->first();
        $isNew = false;

        if (! $user) {
            $isNew = true;
            $user = User::create([
                'name' => $data['name'] ?? Str::of($email)->before('@')->replace(['.', '_', '-'], ' ')->title()->toString(),
                'email' => $email,
                // Password sign-in is gone; keep the column filled with an unusable secret.
                'password' => Hash::make(Str::random(64)),
            ]);
        }

        if (! $user->email_verified_at) {
            $user->forceFill(['email_verified_at' => now()])->save();
        }

        return response()->json([
            'access_token' => $user->createToken('auth_token')->plainTextToken,
            'token_type' => 'Bearer',
            'user' => $user->fresh(),
            'is_new_user' => $isNew,
        ]);
    }

    /** GET /auth/magic?token=… — the link in the email. Hands the token to the app. */
    public function open(Request $request)
    {
        $token = (string) $request->query('token', '');
        $scheme = config('services.rhema.app_scheme', 'wordflow');
        $appUrl = $scheme . '://auth/magic?token=' . urlencode($token);

        return response()
            ->view('magic-link', ['appUrl' => $appUrl, 'hasToken' => $token !== ''])
            ->header('Referrer-Policy', 'no-referrer')
            ->header('Cache-Control', 'no-store');
    }
}
