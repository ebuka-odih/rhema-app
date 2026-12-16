<?php

namespace Tests\Feature;

use App\Models\Sermon;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class SermonAskTest extends TestCase
{
    use RefreshDatabase;

    private const URL = 'https://openrouter.test/api/v1/chat/completions';

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'services.openrouter.key' => 'test-key',
            'services.openrouter.base_url' => 'https://openrouter.test/api/v1',
            'services.openrouter.summary_model' => 'test/model',
        ]);
    }

    private function sermon(User $owner, array $attrs = []): Sermon
    {
        return Sermon::create(array_merge([
            'user_id' => $owner->id,
            'title' => 'Faith that waits',
            'transcription' => 'Habakkuk 2:3 says the vision is for an appointed time. Wait for it.',
            'summary' => '- **Wait**: Habakkuk 2:3',
            'status' => 'completed',
        ], $attrs));
    }

    private function fakeAnswer(string $text = 'The speaker said to wait, citing Habakkuk 2:3.'): void
    {
        Http::fake([self::URL => Http::response(['choices' => [['message' => ['content' => $text]]]])]);
    }

    public function test_answers_from_the_transcript(): void
    {
        $this->fakeAnswer();
        $user = User::factory()->create();
        $sermon = $this->sermon($user);

        $this->actingAs($user)
            ->postJson("/api/sermons/{$sermon->id}/ask", ['question' => 'What did he say about waiting?'])
            ->assertOk()
            ->assertExactJson(['answer' => 'The speaker said to wait, citing Habakkuk 2:3.']);

        Http::assertSent(function (Request $r) {
            $messages = $r['messages'];

            return $r->url() === self::URL
                && $r->hasHeader('Authorization', 'Bearer test-key')
                && $r['model'] === 'test/model'
                && str_contains($messages[0]['content'], 'the vision is for an appointed time')
                && str_contains($messages[0]['content'], 'Faith that waits')
                && end($messages)['content'] === 'What did he say about waiting?';
        });
    }

    public function test_sends_only_the_last_six_history_turns(): void
    {
        $this->fakeAnswer();
        $user = User::factory()->create();
        $sermon = $this->sermon($user);
        $history = array_map(fn ($i) => ['question' => "q$i", 'answer' => "a$i"], range(1, 8));

        $this->actingAs($user)
            ->postJson("/api/sermons/{$sermon->id}/ask", ['question' => 'next', 'history' => $history])
            ->assertOk();

        Http::assertSent(function (Request $r) {
            $m = $r['messages'];

            // system + 6 turns × 2 + the new question
            return count($m) === 14 && $m[1]['content'] === 'q3' && $m[12]['content'] === 'a8';
        });
    }

    public function test_only_the_owner_can_ask(): void
    {
        Http::fake();
        $sermon = $this->sermon(User::factory()->create());

        $this->actingAs(User::factory()->create())
            ->postJson("/api/sermons/{$sermon->id}/ask", ['question' => 'Hi'])
            ->assertForbidden();

        Http::assertNothingSent();
    }

    public function test_requires_sign_in(): void
    {
        $sermon = $this->sermon(User::factory()->create());

        $this->postJson("/api/sermons/{$sermon->id}/ask", ['question' => 'Hi'])->assertUnauthorized();
    }

    public function test_sermon_without_transcript_is_rejected(): void
    {
        Http::fake();
        $user = User::factory()->create();
        $sermon = $this->sermon($user, ['transcription' => null, 'status' => 'processing']);

        $this->actingAs($user)
            ->postJson("/api/sermons/{$sermon->id}/ask", ['question' => 'Hi'])
            ->assertStatus(422)
            ->assertJsonPath('message', 'This sermon has no transcript yet, so there is nothing to ask about.');

        Http::assertNothingSent();
    }

    public function test_validates_the_question(): void
    {
        $user = User::factory()->create();
        $sermon = $this->sermon($user);

        $this->actingAs($user)->postJson("/api/sermons/{$sermon->id}/ask", [])->assertJsonValidationErrors('question');
        $this->actingAs($user)
            ->postJson("/api/sermons/{$sermon->id}/ask", ['question' => str_repeat('a', 501)])
            ->assertJsonValidationErrors('question');
    }

    public function test_provider_error_returns_friendly_502_without_raw_body(): void
    {
        Http::fake([self::URL => Http::response(['error' => ['message' => 'secret upstream detail']], 500)]);
        $user = User::factory()->create();
        $sermon = $this->sermon($user);

        $res = $this->actingAs($user)->postJson("/api/sermons/{$sermon->id}/ask", ['question' => 'Hi']);

        $res->assertStatus(502)->assertExactJson(['message' => 'Could not get an answer right now. Please try again.']);
        $this->assertStringNotContainsString('secret upstream detail', $res->getContent());
    }

    public function test_timeout_returns_502(): void
    {
        Http::fake(fn () => throw new ConnectionException('timed out'));
        $user = User::factory()->create();
        $sermon = $this->sermon($user);

        $this->actingAs($user)
            ->postJson("/api/sermons/{$sermon->id}/ask", ['question' => 'Hi'])
            ->assertStatus(502);
    }

    public function test_missing_ai_config_returns_503(): void
    {
        config(['services.openrouter.key' => null]);
        Http::fake();
        $user = User::factory()->create();
        $sermon = $this->sermon($user);

        $this->actingAs($user)
            ->postJson("/api/sermons/{$sermon->id}/ask", ['question' => 'Hi'])
            ->assertStatus(503);

        Http::assertNothingSent();
    }
}
