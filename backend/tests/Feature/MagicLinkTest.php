<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\MagicLinkSignIn;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class MagicLinkTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();
    }

    /** Requests a link and returns the notification that was emailed. */
    private function requestLink(string $email = 'grace@example.com'): MagicLinkSignIn
    {
        $this->postJson('/api/auth/magic-link', ['email' => $email])->assertOk();

        $sent = null;
        Notification::assertSentOnDemand(MagicLinkSignIn::class, function ($n, $channels, AnonymousNotifiable $to) use ($email, &$sent) {
            $sent = $n;
            return $to->routes['mail'] === strtolower($email);
        });
        return $sent;
    }

    private function tokenFrom(MagicLinkSignIn $n): string
    {
        parse_str(parse_url($n->url, PHP_URL_QUERY), $q);
        return $q['token'];
    }

    public function test_code_signs_in_and_creates_the_account(): void
    {
        $n = $this->requestLink();
        $this->assertMatchesRegularExpression('/^\d{6}$/', $n->code);

        $res = $this->postJson('/api/auth/magic-link/verify', ['email' => 'grace@example.com', 'code' => $n->code]);

        $res->assertOk()->assertJsonStructure(['access_token', 'token_type', 'user' => ['id', 'email']])
            ->assertJson(['is_new_user' => true, 'user' => ['email' => 'grace@example.com', 'name' => 'Grace']]);
        $this->assertNotNull(User::where('email', 'grace@example.com')->first()->email_verified_at);
    }

    public function test_link_token_signs_in(): void
    {
        $n = $this->requestLink();

        $this->postJson('/api/auth/magic-link/verify', ['token' => $this->tokenFrom($n)])
            ->assertOk()->assertJsonStructure(['access_token']);
    }

    public function test_link_and_code_work_only_once(): void
    {
        $n = $this->requestLink();
        $this->postJson('/api/auth/magic-link/verify', ['email' => 'grace@example.com', 'code' => $n->code])->assertOk();

        $this->postJson('/api/auth/magic-link/verify', ['email' => 'grace@example.com', 'code' => $n->code])->assertStatus(422);
        $this->postJson('/api/auth/magic-link/verify', ['token' => $this->tokenFrom($n)])->assertStatus(422);
    }

    public function test_existing_account_is_reused_case_insensitively(): void
    {
        $user = User::factory()->create(['email' => 'pastor@example.com']);
        $n = $this->requestLink('Pastor@Example.com');

        $this->postJson('/api/auth/magic-link/verify', ['email' => 'PASTOR@example.com', 'code' => $n->code])
            ->assertOk()->assertJson(['is_new_user' => false, 'user' => ['id' => $user->id]]);
        $this->assertSame(1, User::count());
    }

    public function test_code_locks_after_five_wrong_attempts(): void
    {
        $n = $this->requestLink();
        $wrong = $n->code === '000000' ? '111111' : '000000';

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/magic-link/verify', ['email' => 'grace@example.com', 'code' => $wrong])->assertStatus(422);
        }
        $this->postJson('/api/auth/magic-link/verify', ['email' => 'grace@example.com', 'code' => $n->code])->assertStatus(422);
    }

    public function test_link_expires_after_fifteen_minutes(): void
    {
        $n = $this->requestLink();
        $this->travel(16)->minutes();

        $this->postJson('/api/auth/magic-link/verify', ['email' => 'grace@example.com', 'code' => $n->code])->assertStatus(422);
    }

    public function test_resend_has_a_cooldown_and_replaces_the_old_link(): void
    {
        $first = $this->requestLink();
        $this->postJson('/api/auth/magic-link', ['email' => 'grace@example.com'])
            ->assertStatus(429)->assertJsonStructure(['retry_after']);

        $this->travel(61)->seconds();
        $this->postJson('/api/auth/magic-link', ['email' => 'grace@example.com'])->assertOk();

        $this->postJson('/api/auth/magic-link/verify', ['token' => $this->tokenFrom($first)])->assertStatus(422);
    }

    public function test_email_link_page_hands_token_to_app_without_using_it(): void
    {
        $n = $this->requestLink();
        $token = $this->tokenFrom($n);

        $this->get('/auth/magic?token=' . urlencode($token))
            ->assertOk()
            ->assertSee('wordflow://auth/magic?token=' . urlencode($token), false)
            ->assertHeader('Cache-Control', 'no-store, private');

        // Opening the page (or an email scanner pre-opening it) must not consume the link.
        $this->postJson('/api/auth/magic-link/verify', ['token' => $token])->assertOk();
    }

    public function test_validation(): void
    {
        $this->postJson('/api/auth/magic-link', ['email' => 'not-an-email'])->assertStatus(422);
        $this->postJson('/api/auth/magic-link/verify', ['email' => 'grace@example.com', 'code' => '12'])->assertStatus(422);
        $this->postJson('/api/auth/magic-link/verify', [])->assertStatus(422);
    }

    public function test_logout_all_revokes_every_token(): void
    {
        $user = User::factory()->create();
        $a = $user->createToken('a')->plainTextToken;
        $user->createToken('b');

        $this->withToken($a)->postJson('/api/logout-all')->assertOk();

        $this->assertSame(0, $user->tokens()->count());
    }
}
