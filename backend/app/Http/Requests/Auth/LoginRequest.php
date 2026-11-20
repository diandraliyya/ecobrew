<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

class LoginRequest extends FormRequest
{
    /**
     * Login tersedia untuk pengguna publik.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Normalisasi email sebelum validasi.
     */
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('email'))) {
            $this->merge([
                'email' => Str::lower(
                    trim($this->input('email'))
                ),
            ]);
        }
    }

    /**
     * Aturan validasi Login EcoBrew.
     */
    public function rules(): array
    {
        return [
            'email' => [
                'required',
                'email',
            ],

            'password' => [
                'required',
                'string',
            ],
        ];
    }

    /**
     * Pesan kesalahan validasi.
     */
    public function messages(): array
    {
        return [
            'email.required' =>
                'Alamat email wajib diisi.',

            'email.email' =>
                'Format email tidak valid.',

            'password.required' =>
                'Kata sandi wajib diisi.',
        ];
    }
}
