<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\Listing;
use App\Models\Message;
use App\Models\Order;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class BuyerChatController extends Controller
{
    /** Daftar percakapan milik Buyer yang login. */
    public function index(Request $request): JsonResponse
    {
        $buyerId = $this->buyerId($request);

        $conversations = Conversation::query()
            ->where('buyer_id', $buyerId)
            ->with($this->conversationRelations())
            ->withCount([
                'messages',
                'messages as unread_count' => function (Builder $query) use ($buyerId) {
                    $query->where('sender_id', '!=', $buyerId)
                        ->whereNull('read_at');
                },
            ])
            ->addSelect([
                'last_message_body' => Message::query()
                    ->select('body')
                    ->whereColumn('conversation_id', 'conversations.id')
                    ->orderByDesc('id')
                    ->limit(1),
            ])
            ->orderByRaw('last_message_at DESC NULLS LAST')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Daftar percakapan berhasil diambil.',
            'data' => $conversations->map(function (Conversation $conversation) {
                return array_merge($this->conversationData($conversation), [
                    'last_message' => $conversation->last_message_body,
                    'last_message_at' => $conversation->last_message_at,
                    'messages_count' => (int) $conversation->messages_count,
                    'unread_count' => (int) $conversation->unread_count,
                ]);
            })->values(),
        ]);
    }

    /** Membuka percakapan berdasarkan listing, tanpa membuat chat duplikat. */
    public function start(Request $request): JsonResponse
    {
        $buyerId = $this->buyerId($request);
        $validated = $request->validate([
            'listing_id' => ['required', 'integer', 'min:1'],
        ]);

        $conversation = DB::transaction(function () use ($buyerId, $validated) {
            // Kunci listing agar dua permintaan start bersamaan tidak membuat duplikat.
            $listing = Listing::query()->lockForUpdate()->findOrFail($validated['listing_id']);

            $existing = Conversation::query()
                ->where('buyer_id', $buyerId)
                ->where('listing_id', $listing->id)
                ->first();

            if ($existing) {
                // Percakapan lama tetap dapat dibuka, termasuk yang ditutup.
                return $existing;
            }

            $seller = $listing->seller()->first(['id', 'role', 'account_status']);

            abort_unless(
                $seller && $seller->role === 'seller'
                && $seller->account_status === 'active'
                && (int) $seller->id !== $buyerId,
                422,
                'Penjual tidak tersedia untuk percakapan baru.'
            );

            // Buyer yang sudah punya pesanan boleh menghubungi Seller
            // meskipun listing kemudian tidak aktif atau stok habis.
            $hasOrder = Order::query()
                ->where('buyer_id', $buyerId)
                ->where('listing_id', $listing->id)
                ->exists();

            abort_unless(
                ($listing->status === 'active' && $listing->published_at !== null) || $hasOrder,
                404,
                'Listing tidak tersedia untuk percakapan baru.'
            );

            // seller_id ditentukan dari database, bukan input frontend.
            return Conversation::query()->firstOrCreate(
                ['listing_id' => $listing->id, 'buyer_id' => $buyerId],
                ['seller_id' => $seller->id, 'status' => Conversation::STATUS_ACTIVE]
            );
        });

        $created = $conversation->wasRecentlyCreated;
        $conversation->load($this->conversationRelations());

        return response()->json([
            'success' => true,
            'message' => $created ? 'Percakapan berhasil dibuat.' : 'Percakapan berhasil dibuka.',
            'data' => $this->conversationData($conversation),
        ], $created ? 201 : 200);
    }

    /** Riwayat pesan, 50 pesan per halaman seperti Chat Seller. */
    public function messages(Request $request, int $id): JsonResponse
    {
        $buyerId = $this->buyerId($request);
        $request->validate(['page' => ['sometimes', 'integer', 'min:1']]);

        $conversation = $this->ownedConversation($buyerId, $id)
            ->with($this->conversationRelations())
            ->firstOrFail();

        $messages = $conversation->messages()
            ->with('sender:id,name')
            ->orderByDesc('id')
            ->paginate(50);

        return response()->json([
            'success' => true,
            'message' => 'Riwayat pesan berhasil diambil.',
            'data' => [
                'conversation' => $this->conversationData($conversation),
                'messages' => $messages->getCollection()->reverse()->values()
                    ->map(fn (Message $message) => $this->messageData($message)),
            ],
            'pagination' => [
                'current_page' => $messages->currentPage(),
                'last_page' => $messages->lastPage(),
                'per_page' => $messages->perPage(),
                'total' => $messages->total(),
            ],
        ]);
    }

    /** Mengirim pesan sebagai Buyer. */
    public function storeMessage(Request $request, int $id): JsonResponse
    {
        $buyerId = $this->buyerId($request);
        $validated = $request->validate([
            'body' => ['required', 'string', 'max:5000'],
        ]);

        $body = trim($validated['body']);
        if ($body === '') {
            throw ValidationException::withMessages(['body' => 'Pesan tidak boleh kosong.']);
        }

        $message = DB::transaction(function () use ($buyerId, $id, $body) {
            $conversation = $this->ownedConversation($buyerId, $id)
                ->lockForUpdate()->firstOrFail();

            abort_unless(
                $conversation->status === Conversation::STATUS_ACTIVE,
                409,
                'Percakapan sudah ditutup.'
            );

            abort_unless(
                $conversation->seller()->where('role', 'seller')
                    ->where('account_status', 'active')->exists(),
                409,
                'Penjual sedang tidak aktif.'
            );

            $message = $conversation->messages()->create([
                'sender_id' => $buyerId,
                'body' => $body,
            ]);

            $conversation->update(['last_message_at' => $message->created_at]);

            return $message;
        });

        $message->load('sender:id,name');

        return response()->json([
            'success' => true,
            'message' => 'Pesan berhasil dikirim.',
            'data' => $this->messageData($message),
        ], 201);
    }

    /** Menandai pesan Seller sebagai dibaca, hanya dalam percakapan Buyer ini. */
    public function markRead(Request $request, int $id): JsonResponse
    {
        $buyerId = $this->buyerId($request);
        $validated = $request->validate([
            'through_message_id' => ['sometimes', 'required', 'integer', 'min:1'],
        ]);
        $conversation = $this->ownedConversation($buyerId, $id)->firstOrFail();

        $query = $conversation->messages()
            ->where('sender_id', $conversation->seller_id)
            ->whereNull('read_at');

        // Opsional: jangan tandai pesan baru yang belum sempat ditampilkan.
        if (isset($validated['through_message_id'])) {
            $query->where('id', '<=', $validated['through_message_id']);
        }

        $now = now();
        $updated = $query->update(['read_at' => $now, 'updated_at' => $now]);

        return response()->json([
            'success' => true,
            'message' => 'Pesan berhasil ditandai sebagai dibaca.',
            'data' => [
                'conversation_id' => $conversation->id,
                'updated_messages' => $updated,
            ],
        ]);
    }

    /** Semua endpoint khusus Buyer aktif. */
    private function buyerId(Request $request): int
    {
        $user = $request->user();
        abort_unless(
            $user && $user->role === 'buyer' && $user->account_status === 'active',
            403,
            'Akses hanya tersedia untuk Buyer aktif.'
        );

        return (int) $user->id;
    }

    private function ownedConversation(int $buyerId, int $id): Builder
    {
        return Conversation::query()->where('buyer_id', $buyerId)->whereKey($id);
    }

    private function conversationRelations(): array
    {
        return ['seller:id,name', 'seller.sellerProfile:user_id,business_name', 'listing:id,title'];
    }

    private function conversationData(Conversation $conversation): array
    {
        return [
            'id' => $conversation->id,
            'status' => $conversation->status,
            'seller' => [
                'id' => $conversation->seller->id,
                'name' => $conversation->seller->name,
                'business_name' => $conversation->seller->sellerProfile?->business_name,
            ],
            'listing' => [
                'id' => $conversation->listing->id,
                'title' => $conversation->listing->title,
            ],
        ];
    }

    private function messageData(Message $message): array
    {
        return [
            'id' => $message->id,
            'sender' => ['id' => $message->sender->id, 'name' => $message->sender->name],
            'body' => $message->body,
            'read_at' => $message->read_at,
            'created_at' => $message->created_at,
        ];
    }
}
