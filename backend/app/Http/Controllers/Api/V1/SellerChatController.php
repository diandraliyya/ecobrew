<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\Message;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SellerChatController extends Controller
{
    /**
     * Mengambil seluruh percakapan milik Penjual
     * yang sedang login.
     */
    public function index(Request $request): JsonResponse
    {
        $sellerId = (int) $request->user()->id;

        $conversations = Conversation::query()
            ->where('seller_id', $sellerId)
            ->with([
                'buyer:id,name',
                'listing:id,title',
            ])
            ->withCount([
                'messages',
                'messages as unread_count' => function (
                    Builder $query
                ) use ($sellerId) {
                    $query
                        ->where('sender_id', '!=', $sellerId)
                        ->whereNull('read_at');
                },
            ])
            ->addSelect([
                'last_message_body' => Message::query()
                    ->select('body')
                    ->whereColumn(
                        'conversation_id',
                        'conversations.id'
                    )
                    ->orderByDesc('id')
                    ->limit(1),
            ])
            ->orderByRaw('last_message_at DESC NULLS LAST')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'message' => 'Daftar percakapan berhasil diambil.',
            'data' => $conversations->map(
                function (Conversation $conversation) {
                    return [
                        'id' => $conversation->id,
                        'status' => $conversation->status,

                        'buyer' => [
                            'id' => $conversation->buyer->id,
                            'name' => $conversation->buyer->name,
                        ],

                        'listing' => [
                            'id' => $conversation->listing->id,
                            'title' => $conversation->listing->title,
                        ],

                        'last_message' =>
                            $conversation->last_message_body,

                        'last_message_at' =>
                            $conversation->last_message_at,

                        'messages_count' =>
                            (int) $conversation->messages_count,

                        'unread_count' =>
                            (int) $conversation->unread_count,
                    ];
                }
            )->values(),
        ], 200);
    }

    /**
     * Mengambil riwayat pesan dalam percakapan.
     */
    public function messages(
        Request $request,
        int $id
    ): JsonResponse {
        $sellerId = (int) $request->user()->id;

        $conversation = Conversation::query()
            ->where('seller_id', $sellerId)
            ->with([
                'buyer:id,name',
                'listing:id,title',
            ])
            ->findOrFail($id);

        $messages = Message::query()
            ->where('conversation_id', $conversation->id)
            ->with('sender:id,name')
            ->orderByDesc('id')
            ->paginate(50);

        // Menampilkan pesan dari yang terlama
        // ke terbaru dalam setiap halaman.
        $messageData = $messages->getCollection()
            ->reverse()
            ->values()
            ->map(function (Message $message) {
                return [
                    'id' => $message->id,

                    'sender' => [
                        'id' => $message->sender->id,
                        'name' => $message->sender->name,
                    ],

                    'body' => $message->body,
                    'read_at' => $message->read_at,
                    'created_at' => $message->created_at,
                ];
            });

        return response()->json([
            'message' => 'Riwayat pesan berhasil diambil.',

            'data' => [
                'conversation' => [
                    'id' => $conversation->id,
                    'status' => $conversation->status,

                    'buyer' => [
                        'id' => $conversation->buyer->id,
                        'name' => $conversation->buyer->name,
                    ],

                    'listing' => [
                        'id' => $conversation->listing->id,
                        'title' => $conversation->listing->title,
                    ],
                ],

                'messages' => $messageData,
            ],

            'pagination' => [
                'current_page' => $messages->currentPage(),
                'last_page' => $messages->lastPage(),
                'per_page' => $messages->perPage(),
                'total' => $messages->total(),
            ],
        ], 200);
    }

    /**
     * Mengirim pesan baru sebagai Penjual.
     */
    public function storeMessage(
        Request $request,
        int $id
    ): JsonResponse {
        $validated = $request->validate([
            'body' => [
                'required',
                'string',
                'max:5000',
            ],
        ]);

        $body = trim($validated['body']);

        if ($body === '') {
            throw ValidationException::withMessages([
                'body' => 'Pesan tidak boleh kosong.',
            ]);
        }

        $sellerId = (int) $request->user()->id;

        $conversation = Conversation::query()
            ->where('seller_id', $sellerId)
            ->findOrFail($id);

        if ($conversation->status !== Conversation::STATUS_ACTIVE) {
            return response()->json([
                'message' => 'Percakapan sudah ditutup.',
            ], 409);
        }

        $message = DB::transaction(function () use (
            $conversation,
            $sellerId,
            $body
        ) {
            $message = $conversation->messages()->create([
                'sender_id' => $sellerId,
                'body' => $body,
            ]);

            $conversation->update([
                'last_message_at' => $message->created_at,
            ]);

            return $message;
        });

        $message->load('sender:id,name');

        return response()->json([
            'message' => 'Pesan berhasil dikirim.',

            'data' => [
                'id' => $message->id,

                'sender' => [
                    'id' => $message->sender->id,
                    'name' => $message->sender->name,
                ],

                'body' => $message->body,
                'read_at' => $message->read_at,
                'created_at' => $message->created_at,
            ],
        ], 201);
    }

    /**
     * Menandai pesan dari Pembeli sebagai sudah dibaca.
     */
    public function markRead(
        Request $request,
        int $id
    ): JsonResponse {
        $sellerId = (int) $request->user()->id;

        $conversation = Conversation::query()
            ->where('seller_id', $sellerId)
            ->findOrFail($id);

        $updated = $conversation->messages()
            ->where('sender_id', $conversation->buyer_id)
            ->whereNull('read_at')
            ->update([
                'read_at' => now(),
                'updated_at' => now(),
            ]);

        return response()->json([
            'message' => 'Pesan berhasil ditandai sebagai dibaca.',
            'data' => [
                'conversation_id' => $conversation->id,
                'updated_messages' => $updated,
            ],
        ], 200);
    }
}
