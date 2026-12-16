<?php

namespace App\Notifications;

use App\Services\MagicLinkService;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class MagicLinkSignIn extends Notification
{
    public function __construct(
        public readonly string $url,
        public readonly string $code,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Your Rhema sign-in link')
            ->greeting('Sign in to Rhema')
            ->line('Tap the button on your phone to sign in.')
            ->action('Sign in to Rhema', $this->url)
            ->line('Or enter this code in the app: **' . $this->code . '**')
            ->line('The link and code work once and expire in ' . MagicLinkService::TTL_MINUTES . ' minutes.')
            ->line("If you didn't ask to sign in, you can ignore this email.");
    }
}
