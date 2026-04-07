<?php

use App\Http\Controllers\Api\AdminAuthController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CatalogController;
use App\Http\Controllers\Api\ClientController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\WarehouseController;
use Illuminate\Support\Facades\Route;

Route::get('/catalog/products', [CatalogController::class, 'index']);
Route::get('/products', [ProductController::class, 'index']);
Route::get('/products/{id}', [ProductController::class, 'show']);

Route::post('/clients', [ClientController::class, 'store'])->middleware('throttle:10,1');
Route::post('/users', [ClientController::class, 'store'])->middleware('throttle:10,1');
Route::post('/clients/session', [ClientController::class, 'login'])->middleware('throttle:5,1');
Route::post('/clients/refresh', [ClientController::class, 'refresh'])->middleware('throttle:20,1');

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
});

Route::middleware(['auth:api', 'client.only'])->group(function () {
    Route::post('/orders', [OrderController::class, 'storeForAuthenticated']);
});

Route::middleware(['auth:admin_api', 'admin.only'])->group(function () {
    Route::get('/auth/admin/me', [AdminAuthController::class, 'me']);
    Route::post('/auth/admin/logout', [AdminAuthController::class, 'logout']);
    Route::get('/admin/orders/stats', [OrderController::class, 'adminStats']);
    Route::post('/admin/orders', [OrderController::class, 'adminStore']);
    Route::get('/admin/orders/{id}/invoice', [OrderController::class, 'adminInvoice']);
    Route::get('/admin/orders/{id}', [OrderController::class, 'adminShow']);
    Route::get('/admin/orders', [OrderController::class, 'adminIndex']);
    Route::get('/admin/clients', [ClientController::class, 'adminIndex']);
    Route::get('/orders', [OrderController::class, 'adminIndex']);
    Route::get('/admin/warehouse-layout', [WarehouseController::class, 'index']);
    Route::post('/admin/products', [ProductController::class, 'store']);
    Route::patch('/admin/products/{id}', [ProductController::class, 'update']);
    Route::delete('/admin/products/{id}', [ProductController::class, 'destroy']);
    Route::patch('/admin/products/{id}/stock', [ProductController::class, 'updateStock']);
});
