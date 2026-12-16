<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <title>Sign in to Rhema</title>
    <style>
        body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
               background: #0B0A09; color: #F4EFE8; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
        main { max-width: 360px; padding: 32px 24px; text-align: center; }
        h1 { font-family: Georgia, "Times New Roman", serif; font-weight: 400; font-size: 34px; margin: 0 0 12px; }
        p { color: #A39B91; font-size: 15px; line-height: 1.5; margin: 0 0 28px; }
        a.button { display: block; height: 56px; line-height: 56px; border-radius: 28px; background: #F4EFE8;
                   color: #0B0A09; font-weight: 600; text-decoration: none; }
    </style>
</head>
<body>
<main>
    @if ($hasToken)
        <h1>Opening Rhema…</h1>
        <p>If the app doesn't open, tap the button below on the phone that has Rhema installed, or type the 6-digit code from the email into the app.</p>
        <a class="button" href="{{ $appUrl }}">Open Rhema</a>
        <script>window.location.replace(@json($appUrl));</script>
    @else
        <h1>Link not valid</h1>
        <p>Ask for a new sign-in link in the Rhema app.</p>
    @endif
</main>
</body>
</html>
