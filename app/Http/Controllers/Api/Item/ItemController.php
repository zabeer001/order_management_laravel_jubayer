<?php

namespace App\Http\Controllers\Api\Item;

use App\Http\Controllers\Api\Item\Services\ItemDeleteService;
use App\Http\Controllers\Api\Item\Services\ItemIndexService;
use App\Http\Controllers\Api\Item\Services\ItemShowService;
use App\Http\Controllers\Api\Item\Services\ItemStoreService;
use App\Http\Controllers\Api\Item\Services\ItemUpdateService;
use App\Http\Controllers\Controller;
use App\Models\Item;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ItemController extends Controller
{
    public function __construct()
    {
        $this->middleware(['auth:api', 'active_account']);
        $this->middleware('throttle:60,1');
    }

    public function index(Request $request, ItemIndexService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function store(Request $request, ItemStoreService $service): JsonResponse
    {
        return $service->handle($request);
    }

    public function show(Item $item, ItemShowService $service): JsonResponse
    {
        return $service->handle($item);
    }

    public function update(Request $request, Item $item, ItemUpdateService $service): JsonResponse
    {
        return $service->handle($request, $item);
    }

    public function destroy(Item $item, ItemDeleteService $service): JsonResponse
    {
        return $service->handle($item);
    }
}
