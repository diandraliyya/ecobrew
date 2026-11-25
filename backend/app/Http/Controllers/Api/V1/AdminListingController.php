<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Listing;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminListingController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', 'string', 'max:50'],
            'purity' => ['nullable', 'string', 'max:50'],
            'moisture_condition' => ['nullable', 'string', 'max:50'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = Listing::query()
            ->with('seller:id,name');

        if (!empty($validated['q'])) {
            $keyword = $validated['q'];

            $query->where(function ($q) use ($keyword) {
                $q->where('title', 'ilike', "%{$keyword}%")
                  ->orWhereHas('seller', function ($seller) use ($keyword) {
                      $seller->where('name', 'ilike', "%{$keyword}%");
                  });
            });
        }

        foreach (['status', 'purity', 'moisture_condition'] as $field) {
            if (!empty($validated[$field])) {
                $query->where($field, $validated[$field]);
            }
        }

        $listings = $query
            ->latest()
            ->paginate($validated['per_page'] ?? 10);

        $data = $listings->getCollection()->map(function ($listing) {
            return [
                'id' => $listing->id,
                'title' => $listing->title,
                'description' => $listing->description,
                'purity' => $listing->purity,
                'moisture_condition' => $listing->moisture_condition,
                'accumulation_cycle' => $listing->accumulation_cycle,
                'nominal_quantity_kg' => $listing->nominal_quantity_kg,
                'price_per_kg' => $listing->price_per_kg,
                'pickup_address' => $listing->pickup_address,
                'pickup_days' => $listing->pickup_days,
                'pickup_time_from' => $listing->pickup_time_from,
                'pickup_time_to' => $listing->pickup_time_to,
                'status' => $listing->status,
                'primary_image_url' => null,
                'latest_collected_on' => null,
                'seller' => [
                    'name' => $listing->seller?->name,
                    'business_name' => null,
                    'business_address' => null,
                ],
            ];
        })->values();

        return response()->json([
            'data' => $data,
            'meta' => [
                'current_page' => $listings->currentPage(),
                'last_page' => $listings->lastPage(),
                'per_page' => $listings->perPage(),
                'total' => $listings->total(),
            ],
        ]);
    }
}
