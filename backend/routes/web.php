<?php

use App\Http\Controllers\Api\MagicLinkController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

// The link in the sign-in email; hands the token to the app.
Route::get('/auth/magic', [MagicLinkController::class, 'open'])->middleware('throttle:30,1');
