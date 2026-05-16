<?php

use App\Http\Controllers\Api\AdminAuthController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CatalogController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ChatbotCatalogController;
use App\Http\Controllers\Api\ChatbotController;
use App\Http\Controllers\Api\ClientController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\PasswordResetController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\ServiceRequestController;
use App\Http\Controllers\Api\WarehouseController;
use Illuminate\Support\Facades\Route;

Route::get('/catalog/products', [CatalogController::class, 'index']);
Route::get('/catalog/chat-search', [ChatbotCatalogController::class, 'search']);
Route::get('/catalog/chat-list', [ChatbotCatalogController::class, 'list']);
Route::post('/chatbot', [ChatbotController::class, 'chat'])->middleware('throttle:90,1');
Route::get('/products', [ProductController::class, 'index']);
Route::get('/products/category/{catalog_category}', [ProductController::class, 'byCategory']);
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/products/categories', [ProductController::class, 'categories']);
Route::get('/products/{id}', [ProductController::class, 'show']);

Route::post('/register', [ClientController::class, 'store'])->middleware('throttle:10,1');
Route::post('/clients', [ClientController::class, 'store'])->middleware('throttle:10,1');
Route::post('/users', [ClientController::class, 'store'])->middleware('throttle:10,1');
Route::post('/clients/session', [ClientController::class, 'login'])->middleware('throttle:5,1');
Route::post('/clients/refresh', [ClientController::class, 'refresh'])->middleware('throttle:20,1');
Route::post('/auth/password/request-code', [PasswordResetController::class, 'requestCode'])->middleware('throttle:5,1');
Route::post('/auth/password/verify-code', [PasswordResetController::class, 'verifyCode'])->middleware('throttle:10,1');
Route::post('/auth/password/reset', [PasswordResetController::class, 'resetPassword'])->middleware('throttle:5,1');
Route::post('/service-requests', [ServiceRequestController::class, 'store'])->middleware('throttle:15,1');

Route::post('/auth/admin/login', [AdminAuthController::class, 'login'])->middleware('throttle:5,1');
Route::post('/auth/admin/refresh', [AdminAuthController::class, 'refresh'])->middleware('throttle:20,1');

Route::get('/carts', [CartController::class, 'show']);
Route::put('/carts', [CartController::class, 'upsert']);

Route::middleware(['auth:api', 'client.only'])->group(function () {
    Route::post('/clients/logout', [ClientController::class, 'logout']);
});

Route::middleware(['auth:api', 'client.only', 'client.owns'])->group(function () {
    Route::get('/clients/{id}', [ClientController::class, 'show']);
    Route::patch('/clients/{id}', [ClientController::class, 'update']);
    Route::get('/clients/{id}/orders', [OrderController::class, 'index']);
    Route::post('/clients/{id}/orders', [OrderController::class, 'store']);
    Route::get('/clients/{id}/service-requests', [ServiceRequestController::class, 'indexForClient']);
});

Route::middleware(['auth:api', 'client.only'])->group(function () {
    Route::post('/orders', [OrderController::class, 'storeForAuthenticated']);
});

Route::middleware(['auth:admin_api', 'admin.only'])->group(function () {
    Route::get('/auth/admin/me', [AdminAuthController::class, 'me']);
    Route::post('/auth/admin/logout', [AdminAuthController::class, 'logout']);
    Route::get('/admin/orders/stats', [OrderController::class, 'adminStats']);
    Route::get('/admin/orders/{id}/invoice', [OrderController::class, 'adminInvoice']);
    Route::get('/admin/orders/{id}', [OrderController::class, 'adminShow']);
    Route::get('/admin/orders', [OrderController::class, 'adminIndex']);
    Route::put('/admin/orders/{id}', [OrderController::class, 'adminUpdate']);
    Route::delete('/admin/orders/{id}', [OrderController::class, 'adminDestroy']);
    Route::get('/admin/clients', [ClientController::class, 'adminIndex']);
    Route::get('/admin/service-requests', [ServiceRequestController::class, 'adminIndex']);
    Route::patch('/admin/service-requests/{id}', [ServiceRequestController::class, 'adminUpdate']);
    Route::delete('/admin/service-requests/{id}', [ServiceRequestController::class, 'adminDestroy']);
    Route::get('/admin/warehouse-layout', [WarehouseController::class, 'index']);
    Route::post('/products', [ProductController::class, 'store']);
    Route::post('/admin/products', [ProductController::class, 'store']);
    Route::patch('/admin/products/{id}', [ProductController::class, 'update']);
    Route::delete('/admin/products/{id}', [ProductController::class, 'destroy']);
    Route::patch('/admin/products/{id}/stock', [ProductController::class, 'updateStock']);
});
