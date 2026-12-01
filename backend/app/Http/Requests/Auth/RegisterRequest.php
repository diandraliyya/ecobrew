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
                'required_if:role,seller',
                'nullable',
                'string',
                'max:30',
            ],

            'address' => [
                'nullable',
                'string',
                'max:2000',
            ],

            // Informasi usaha hanya diwajibkan untuk pendaftar Penjual.
            'business_name' => [
                'required_if:role,seller',
                'nullable',
                'string',
                'max:160',
            ],
            'business_description' => [
                'nullable',
                'string',
                'max:5000',
            ],
            'business_address' => [
                'required_if:role,seller',
                'nullable',
                'string',
                'max:2000',
            ],
            'business_latitude' => [
                'required_if:role,seller',
                'numeric',
                'between:-90,90',
            ],
            'business_longitude' => [
                'required_if:role,seller',
                'numeric',
                'between:-180,180',
            ],
            'verification_document' => [
                'required_if:role,seller',
                'file',
                'mimes:pdf,jpg,jpeg,png',
                'max:5120',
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

            'phone.required_if' =>
                'Nomor telepon wajib diisi untuk pendaftaran Penjual.',
            'business_name.required_if' =>
                'Nama usaha wajib diisi.',
            'business_address.required_if' =>
                'Alamat usaha wajib diisi.',
            'business_latitude.required_if' =>
                'Titik lintang lokasi usaha wajib diisi.',
            'business_latitude.between' =>
                'Titik lintang harus berada antara -90 dan 90.',
            'business_longitude.required_if' =>
                'Titik bujur lokasi usaha wajib diisi.',
            'business_longitude.between' =>
                'Titik bujur harus berada antara -180 dan 180.',
            'verification_document.required_if' =>
                'Surat pernyataan bertanda tangan wajib diunggah.',
            'verification_document.mimes' =>
                'Surat pernyataan harus berformat PDF, JPG, JPEG, atau PNG.',
            'verification_document.max' =>
                'Ukuran surat pernyataan maksimal 5 MB.',
        ];
    }
}
