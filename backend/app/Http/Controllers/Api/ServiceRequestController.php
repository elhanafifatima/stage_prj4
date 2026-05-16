<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceRequest;
use App\Models\User;
use App\Rules\HumanText;
use App\Rules\PhoneDigits;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Tymon\JWTAuth\Facades\JWTAuth;

class ServiceRequestController extends Controller
{
    private const STATUSES = ['pending', 'in_progress', 'completed'];

    public function store(Request $request)
    {
        $validated = $request->validate([
            'fullName' => ['required', 'string', 'max:200', new HumanText(2)],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['required', 'string', 'max:32', new PhoneDigits],
            'address' => ['required', 'string', 'max:400', new HumanText(2)],
            'serviceType' => ['required', Rule::in([
                'camera_installation',
                'camera_repair',
                'installation',
                'repair_maintenance',
                'security_consultation',
            ])],
            'description' => ['required', 'string', 'max:4000', new HumanText(8)],
            'preferredAppointmentDate' => ['required', 'date', 'after_or_equal:today'],
        ]);

        $clientId = $this->optionalAuthenticatedClientId($request);
        $serviceType = $this->normalizeServiceType((string) $validated['serviceType']);

        $row = ServiceRequest::create([
            'client_id' => $clientId,
            'full_name' => $validated['fullName'],
            'email' => strtolower(trim((string) $validated['email'])),
            'phone' => preg_replace('/\D+/', '', (string) $validated['phone']) ?? '',
            'address' => trim((string) $validated['address']),
            'service_type' => $serviceType,
            'description' => trim((string) $validated['description']),
            'preferred_appointment_date' => $validated['preferredAppointmentDate'],
            'status' => 'pending',
            'admin_notes' => null,
        ]);

        return response()->json($this->transform($row), 201);
    }

    public function indexForClient(Request $request, string $id)
    {
        $client = User::query()->where('_id', $id)->where('role', 'client')->first();
        if (! $client) {
            abort(404);
        }

        $email = strtolower(trim((string) ($client->email ?? '')));
        $query = ServiceRequest::query()->orderByDesc('created_at');
        $query->where(function ($sub) use ($id, $email) {
            $sub->where('client_id', $id);
            if ($email !== '') {
                $sub->orWhere('email', $email);
            }
        });

        $rows = $query->get();

        return response()->json([
            'data' => $rows->map(fn (ServiceRequest $row) => $this->transform($row))->values(),
        ]);
    }

    public function adminIndex(Request $request)
    {
        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:200'],
            'status' => ['nullable', Rule::in(self::STATUSES)],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = ServiceRequest::query()->orderByDesc('created_at');
        $q = trim((string) ($validated['q'] ?? ''));
        if ($q !== '') {
            $query->where(function ($sub) use ($q) {
                $sub->where('full_name', 'like', '%'.$q.'%')
                    ->orWhere('email', 'like', '%'.$q.'%')
                    ->orWhere('phone', 'like', '%'.$q.'%')
                    ->orWhere('service_type', 'like', '%'.$q.'%');
            });
        }
        if (! empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        $perPage = (int) ($validated['per_page'] ?? 20);
        $rows = $query->paginate($perPage);

        return response()->json([
            'data' => collect($rows->items())->map(fn (ServiceRequest $row) => $this->transform($row))->values(),
            'meta' => [
                'total' => $rows->total(),
                'per_page' => $rows->perPage(),
                'current_page' => $rows->currentPage(),
                'last_page' => $rows->lastPage(),
            ],
        ]);
    }

    public function adminUpdate(Request $request, string $id)
    {
        $row = ServiceRequest::query()->find($id);
        if (! $row) {
            abort(404);
        }

        $validated = $request->validate([
            'status' => ['sometimes', Rule::in(self::STATUSES)],
            'adminNotes' => ['sometimes', 'nullable', 'string', 'max:2500'],
        ]);

        if (array_key_exists('status', $validated)) {
            $row->status = $validated['status'];
        }
        if (array_key_exists('adminNotes', $validated)) {
            $row->admin_notes = $validated['adminNotes'];
        }
        $row->save();

        return response()->json($this->transform($row->fresh()));
    }

    public function adminDestroy(string $id)
    {
        $row = ServiceRequest::query()->find($id);
        if (! $row) {
            abort(404);
        }
        $row->delete();

        return response()->json(['message' => 'Service request deleted']);
    }

    private function normalizeServiceType(string $raw): string
    {
        return match ($raw) {
            'installation', 'camera_installation' => 'camera_installation',
            'repair_maintenance', 'security_consultation', 'camera_repair' => 'camera_repair',
            default => $raw,
        };
    }

    private function optionalAuthenticatedClientId(Request $request): ?string
    {
        if (! $request->bearerToken()) {
            return null;
        }

        try {
            $user = JWTAuth::parseToken()->authenticate();
            if ($user instanceof User && ($user->role ?? 'client') === 'client') {
                return (string) $user->getKey();
            }
        } catch (\Throwable) {
            // Invalid or expired token: treat as guest submission.
        }

        return null;
    }

    private function transform(ServiceRequest $row): array
    {
        return [
            'id' => (string) $row->getKey(),
            'clientId' => $row->client_id !== null && $row->client_id !== '' ? (string) $row->client_id : null,
            'fullName' => (string) $row->full_name,
            'email' => (string) $row->email,
            'phone' => (string) $row->phone,
            'address' => (string) $row->address,
            'serviceType' => (string) $row->service_type,
            'description' => (string) $row->description,
            'preferredAppointmentDate' => $row->preferred_appointment_date?->toDateString(),
            'status' => (string) ($row->status ?? 'pending'),
            'adminNotes' => $row->admin_notes,
            'createdAt' => $row->created_at?->toIso8601String(),
        ];
    }
}
