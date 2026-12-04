import { useEffect, useRef, useState } from 'react'
import {
  Building2,
  Camera,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  MapPin,
  Save,
  Store,
  UserRound,
  X,
} from 'lucide-react'

import SellerNavbar from '../components/layout/SellerNavbar'
import api from '../services/api'
import { useNavigate } from 'react-router-dom'

const DAYS = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
]

const INITIAL_FORM = {
  name: '',
  email: '',
  phone: '',
  business_name: '',
  description: '',
  business_address: '',
  business_latitude: '',
  business_longitude: '',
  operating_days: [],
  opens_at: '',
  closes_at: '',
  collection_start_time: '',
  collection_end_time: '',
  average_daily_kg: '',
  handoff_point: '',
  container_type: '',
}

const inputClass =
  'w-full rounded-xl border border-[#E9DED4] bg-white px-4 py-3 text-sm text-[#361F1A] outline-none transition placeholder:text-[#B5A69B] focus:border-[#8B6855] focus:ring-2 focus:ring-[#8B6855]/10'

function Section({ icon: Icon, title, description, children }) {
  return (
    <section className="rounded-2xl border border-[#EFE6DE] bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F5EDE3] text-[#795B49]">
          <Icon size={21} />
        </div>

        <div>
          <h2 className="font-bold text-[#361F1A]">{title}</h2>
          <p className="mt-1 text-xs text-[#95867B]">{description}</p>
        </div>
      </div>

      {children}
    </section>
  )
}

function Field({
  label,
  name,
  value,
  onChange,
  error,
  type = 'text',
  placeholder = '',
  required = false,
  ...props
}) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-semibold text-[#514039]"
      >
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>

      <input
        id={name}
        name={name}
        type={type}
        value={value ?? ''}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className={`${inputClass} ${error ? 'border-red-400' : ''}`}
        {...props}
      />

      {error && (
        <p className="mt-1.5 text-xs text-red-600">{error}</p>
      )}
    </div>
  )
}

function TextareaField({
  label,
  name,
  value,
  onChange,
  error,
  placeholder = '',
  rows = 3,
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-semibold text-[#514039]"
      >
        {label}
      </label>

      <textarea
        id={name}
        name={name}
        value={value ?? ''}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        className={`${inputClass} resize-y ${error ? 'border-red-400' : ''}`}
      />

      {error && (
        <p className="mt-1.5 text-xs text-red-600">{error}</p>
      )}
    </div>
  )
}

function mapProfileData(data) {
  const user = data?.user || {}
  const profile = data?.profile || {}

  return {
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
    business_name: profile.business_name || '',
    description: profile.description || '',
    business_address: profile.business_address || '',
    business_latitude: profile.business_latitude ?? '',
    business_longitude: profile.business_longitude ?? '',
    operating_days: Array.isArray(profile.operating_days)
      ? profile.operating_days
      : [],
    opens_at: profile.opens_at || '',
    closes_at: profile.closes_at || '',
    collection_start_time: profile.collection_start_time || '',
    collection_end_time: profile.collection_end_time || '',
    average_daily_kg: profile.average_daily_kg ?? '',
    handoff_point: profile.handoff_point || '',
    container_type: profile.container_type || '',
  }
}

function SellerProfileEditPage() {
  const [form, setForm] = useState(INITIAL_FORM)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const fileInputRef = useRef(null)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const navigate = useNavigate()

  // Mengambil data profil dari Laravel
  useEffect(() => {
    let active = true

    async function fetchProfile() {
      try {
        const response = await api.get('/api/v1/seller/profile')

        if (!active) return

        const data = response.data?.data

        setForm(mapProfileData(data))
        setImagePreview(data?.profile?.cover_image_url || '')
      } catch (err) {
        if (!active) return

        setError(
          err.response?.data?.message ||
          'Gagal mengambil data profil. Silakan coba kembali.'
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    fetchProfile()

    return () => {
      active = false
    }
  }, [])

  // Membersihkan URL preview gambar sementara
  useEffect(() => {
    return () => {
      if (imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview)
      }
    }
  }, [imagePreview])

  function handleChange(event) {
    const { name, value } = event.target

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }))

    setFieldErrors((prev) => ({
      ...prev,
      [name]: undefined,
    }))

    setError('')
    setSuccess('')
  }

  function toggleDay(day) {
    setForm((prev) => {
      const selected = prev.operating_days.includes(day)

      return {
        ...prev,
        operating_days: selected
          ? prev.operating_days.filter((item) => item !== day)
          : DAYS.filter((item) =>
              [...prev.operating_days, day].includes(item)
            ),
      }
    })
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0]

    if (!file) return

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ]

    if (!allowedTypes.includes(file.type)) {
      setError('Format foto harus JPG, PNG, atau WebP.')
      event.target.value = ''
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      setError('Ukuran foto maksimal 2 MB.')
      event.target.value = ''
      return
    }

    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
    setError('')
    setSuccess('')
  }

  function getFieldError(name) {
    const value = fieldErrors[name] || fieldErrors[`${name}.0`]

    return Array.isArray(value) ? value[0] : value
  }

  // Menyimpan perubahan profil
  async function handleSubmit(event) {
    event.preventDefault()

    setSaving(true)
    setError('')
    setSuccess('')
    setFieldErrors({})

    try {
      const formData = new FormData()

      const scalarFields = [
        'name',
        'email',
        'phone',
        'business_name',
        'description',
        'business_address',
        'business_latitude',
        'business_longitude',
        'opens_at',
        'closes_at',
        'collection_start_time',
        'collection_end_time',
        'average_daily_kg',
        'handoff_point',
        'container_type',
      ]

      scalarFields.forEach((key) => {
        formData.append(key, String(form[key] ?? ''))
      })

      // Laravel menerima array melalui notasi operating_days[index].
      if (form.operating_days.length > 0) {
        form.operating_days.forEach((day, index) => {
          formData.append(`operating_days[${index}]`, day)
        })
      } else {
        // Nilai kosong dikonversi menjadi null oleh Laravel.
        formData.append('operating_days', '')
      }

      if (imageFile) {
        formData.append('cover_image', imageFile)
      }

      // Method spoofing agar Laravel membaca multipart form.
      formData.append('_method', 'PUT')

      const response = await api.post(
        '/api/v1/seller/profile',
        formData
      )

      const data = response.data?.data

      setForm(mapProfileData(data))
      setImagePreview(data?.profile?.cover_image_url || '')
      setImageFile(null)

      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }

      navigate('/seller/profile', {
          replace: true,
          state: {
              successMessage: 'Profil kedai berhasil diperbarui.',
          },
      })
    } catch (err) {
      const responseData = err.response?.data

      if (err.response?.status === 422 && responseData?.errors) {
        setFieldErrors(responseData.errors)
        setError('Periksa kembali data yang masih belum sesuai.')
      } else {
        setError(
          responseData?.message ||
          'Gagal menyimpan perubahan profil. Silakan coba kembali.'
        )
      }
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFF8F2]">
        <SellerNavbar />

        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="text-center">
            <LoaderCircle
              className="mx-auto animate-spin text-[#795B49]"
              size={36}
            />
            <p className="mt-3 text-sm text-[#95867B]">
              Memuat profil usaha...
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#FFF8F2]">
      <SellerNavbar />

      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-7 lg:px-10">

        {/* Page Heading */}
        <div className="mb-8">
          <p className="mb-2 text-sm text-[#A18F82]">
            Penjual / Profil
          </p>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#361F1A] sm:text-3xl">
                Profil Usaha
              </h1>

              <p className="mt-2 text-sm text-[#95867B]">
                Kelola informasi akun dan identitas usaha Anda di EcoBrew.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-full bg-[#EAF2E7] px-4 py-2 text-xs font-semibold text-[#47664C]">
              <CheckCircle2 size={15} />
              Mitra Terverifikasi
            </div>
          </div>
        </div>

        {/* Feedback */}
        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <X size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-5 flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
          >
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Foto Profil Usaha */}
          <section className="rounded-2xl border border-[#EFE6DE] bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <div className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#EFE6DE] bg-[#F5EDE3]">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Foto profil usaha"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Store size={42} className="text-[#947762]" />
                )}
              </div>

              <div className="flex-1 text-center sm:text-left">
                <h2 className="font-bold text-[#361F1A]">
                  Foto Profil Usaha
                </h2>

                <p className="mt-1 text-sm text-[#95867B]">
                  Gunakan foto kedai atau tempat usaha agar Pembeli
                  lebih mudah mengenali usaha Anda.
                </p>

                <div className="mt-4 flex flex-wrap justify-center gap-3 sm:justify-start">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#4E342E] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#36221D]"
                  >
                    <Camera size={16} />
                    Pilih Foto
                  </button>

                  {imageFile && (
                    <span className="self-center text-xs text-[#95867B]">
                      {imageFile.name}
                    </span>
                  )}
                </div>

                <p className="mt-3 text-xs text-[#A18F82]">
                  JPG, PNG, atau WebP. Maksimal 2 MB.
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </div>
            </div>
          </section>

          {/* Informasi Akun */}
          <Section
            icon={UserRound}
            title="Informasi Akun"
            description="Informasi pribadi yang digunakan untuk akun EcoBrew."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Nama Lengkap"
                name="name"
                value={form.name}
                onChange={handleChange}
                error={getFieldError('name')}
                placeholder="Masukkan nama lengkap"
                required
              />

              <Field
                label="Email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                error={getFieldError('email')}
                placeholder="nama@email.com"
                required
              />

              <Field
                label="Nomor Telepon"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange}
                error={getFieldError('phone')}
                placeholder="08xxxxxxxxxx"
              />
            </div>
          </Section>

          {/* Informasi Usaha */}
          <Section
            icon={Building2}
            title="Informasi Usaha"
            description="Informasi dasar mengenai kedai atau tempat usaha Anda."
          >
            <div className="space-y-5">
              <Field
                label="Nama Usaha"
                name="business_name"
                value={form.business_name}
                onChange={handleChange}
                error={getFieldError('business_name')}
                placeholder="Contoh: Kafe Lestari & Roastery"
                required
              />

              <TextareaField
                label="Deskripsi Usaha"
                name="description"
                value={form.description}
                onChange={handleChange}
                error={getFieldError('description')}
                placeholder="Ceritakan sedikit mengenai usaha Anda..."
              />

              <TextareaField
                label="Alamat Usaha"
                name="business_address"
                value={form.business_address}
                onChange={handleChange}
                error={getFieldError('business_address')}
                placeholder="Masukkan alamat lengkap usaha..."
                rows={3}
              />

              <div>
                <div className="mb-3 flex items-center gap-2">
                  <MapPin size={17} className="text-[#947762]" />
                  <h3 className="text-sm font-semibold text-[#514039]">
                    Koordinat Lokasi Usaha
                  </h3>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field
                    label="Latitude"
                    name="business_latitude"
                    type="number"
                    step="any"
                    value={form.business_latitude}
                    onChange={handleChange}
                    error={getFieldError('business_latitude')}
                    placeholder="-7.2575"
                  />

                  <Field
                    label="Longitude"
                    name="business_longitude"
                    type="number"
                    step="any"
                    value={form.business_longitude}
                    onChange={handleChange}
                    error={getFieldError('business_longitude')}
                    placeholder="112.7521"
                  />
                </div>

                <p className="mt-2 text-xs text-[#A18F82]">
                  Isi koordinat lokasi usaha apabila tersedia.
                </p>
              </div>
            </div>
          </Section>

          {/* Jadwal Operasional */}
          <Section
            icon={Clock3}
            title="Jadwal Operasional"
            description="Atur hari dan waktu usaha Anda beroperasi."
          >
            <div className="space-y-5">
              <div>
                <label className="mb-3 block text-sm font-semibold text-[#514039]">
                  Hari Operasional
                </label>

                <div className="flex flex-wrap gap-2">
                  {DAYS.map((day) => {
                    const selected = form.operating_days.includes(day)

                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        aria-pressed={selected}
                        className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                          selected
                            ? 'border-[#4E342E] bg-[#4E342E] text-white'
                            : 'border-[#E9DED4] bg-white text-[#76665B] hover:bg-[#F8F0E7]'
                        }`}
                      >
                        {day}
                      </button>
                    )
                  })}
                </div>

                {getFieldError('operating_days') && (
                  <p className="mt-2 text-xs text-red-600">
                    {getFieldError('operating_days')}
                  </p>
                )}
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Jam Buka"
                  name="opens_at"
                  type="time"
                  value={form.opens_at}
                  onChange={handleChange}
                  error={getFieldError('opens_at')}
                />

                <Field
                  label="Jam Tutup"
                  name="closes_at"
                  type="time"
                  value={form.closes_at}
                  onChange={handleChange}
                  error={getFieldError('closes_at')}
                />
              </div>
            </div>
          </Section>

          {/* Informasi Pengumpulan */}
          <Section
            icon={Clock3}
            title="Informasi Pengumpulan Ampas"
            description="Atur waktu dan kapasitas pengumpulan ampas kopi."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Mulai Pengumpulan"
                name="collection_start_time"
                type="time"
                value={form.collection_start_time}
                onChange={handleChange}
                error={getFieldError('collection_start_time')}
              />

              <Field
                label="Akhir Pengumpulan"
                name="collection_end_time"
                type="time"
                value={form.collection_end_time}
                onChange={handleChange}
                error={getFieldError('collection_end_time')}
              />

              <Field
                label="Rata-rata Ampas per Hari (kg)"
                name="average_daily_kg"
                type="number"
                min="0"
                step="0.01"
                value={form.average_daily_kg}
                onChange={handleChange}
                error={getFieldError('average_daily_kg')}
                placeholder="Contoh: 15"
              />

              <Field
                label="Jenis Wadah"
                name="container_type"
                value={form.container_type}
                onChange={handleChange}
                error={getFieldError('container_type')}
                placeholder="Contoh: Ember tertutup 15 liter"
              />
            </div>

            <div className="mt-5">
              <TextareaField
                label="Titik Serah Terima"
                name="handoff_point"
                value={form.handoff_point}
                onChange={handleChange}
                error={getFieldError('handoff_point')}
                placeholder="Contoh: Pintu belakang kedai, dekat area parkir..."
              />
            </div>
          </Section>

          {/* Tombol Simpan */}
          <div className="flex flex-col-reverse justify-end gap-3 pb-8 sm:flex-row">
            <button
              type="button"
              onClick={() => navigate('/seller/profile')}
              disabled={saving}
              className="rounded-xl border border-[#E9DED4] bg-white px-6 py-3 text-sm font-semibold text-[#705B4D] transition hover:bg-[#F8F0E7] disabled:opacity-50"
            >
              Batalkan Perubahan
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4E342E] px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#36221D] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save size={17} />
                  Simpan Perubahan
                </>
              )}
            </button>
          </div>

        </form>
      </main>
    </div>
  )
}

export default SellerProfileEditPage
