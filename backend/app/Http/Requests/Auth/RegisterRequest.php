<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Support\Str;

class RegisterRequest extends FormRequest
{
    /**
     * Registrasi tersedia untuk publik.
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
     * Validasi data registrasi EcoBrew.
     */
    public function rules(): array
    {
        return [
            'name' => [
                'required',
                'string',
                'max:120',
            ],

            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email'),
            ],

            'password' => [
                'required',
                'string',
                Password::min(8),
            ],

            'role' => [
                'required',
                Rule::in(['buyer', 'seller']),
            ],

            'phone' => [
                'nullable',
                'string',
                'max:30',
            ],

            'address' => [
                'nullable',
                'string',
                'max:2000',
            ],
        ];
    }

    /**
     * Pesan error validasi.
     */
    public function messages(): array
    {
        return [
            'name.required' =>
                'Nama lengkap wajib diisi.',

            'email.required' =>
                'Alamat email wajib diisi.',

            'email.email' =>
                'Format email tidak valid.',

            'email.unique' =>
                'Email sudah terdaftar.',

            'password.required' =>
                'Kata sandi wajib diisi.',

            'role.required' =>
                'Pilih peran Pembeli atau Penjual.',

            'role.in' =>
                'Peran yang dipilih tidak valid.',
        ];
    }
}
