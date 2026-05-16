<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class ServiceRequest extends Model
{
    protected $connection = 'mongodb';

    protected $collection = 'service_requests';

    public function __construct(array $attributes = [])
    {
        parent::__construct($attributes);
        $this->collection = (string) env('MONGODB_SERVICE_REQUESTS_COLLECTION', 'service_requests');
    }

    protected $fillable = [
        'client_id',
        'full_name',
        'email',
        'phone',
        'address',
        'service_type',
        'description',
        'preferred_appointment_date',
        'status',
        'admin_notes',
    ];

    protected function casts(): array
    {
        return [
            'preferred_appointment_date' => 'datetime',
        ];
    }
}
