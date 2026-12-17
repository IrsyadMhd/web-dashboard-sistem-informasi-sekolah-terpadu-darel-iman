import React from 'react'

/**
 * Resolves the normalized gender ('male' | 'female' | null) from database gender or parent relation fields.
 * Never guesses gender from a person's name.
 */
export function normalizeAvatarGender(gender, hubungan) {
    const raw = String(gender || hubungan || '')
        .trim()
        .toLowerCase()

    if (!raw) return null

    if (
        raw === 'l' ||
        raw === 'm' ||
        raw === 'lk' ||
        raw === 'laki' ||
        raw === 'laki-laki' ||
        raw === 'laki laki' ||
        raw === 'male' ||
        raw === 'pria' ||
        raw === 'putra' ||
        raw === 'ikhwan' ||
        raw === 'ayah' ||
        raw === 'bapak' ||
        raw === 'suami' ||
        raw === 'kakek' ||
        raw === 'paman'
    ) {
        return 'male'
    }

    if (
        raw === 'p' ||
        raw === 'f' ||
        raw === 'pr' ||
        raw === 'perempuan' ||
        raw === 'female' ||
        raw === 'wanita' ||
        raw === 'putri' ||
        raw === 'akhwat' ||
        raw === 'ibu' ||
        raw === 'mama' ||
        raw === 'ummi' ||
        raw === 'istri' ||
        raw === 'nenek' ||
        raw === 'bibi'
    ) {
        return 'female'
    }

    return null
}

/**
 * Resolves role-category ('staff' | 'parent' | 'student') from category string.
 */
export function normalizeAvatarCategory(category, hubungan) {
    const raw = String(category || '').trim().toLowerCase()
    if (raw === 'parent' || raw === 'orang_tua' || raw === 'orangtua' || raw === 'wali') {
        return 'parent'
    }
    if (raw === 'student' || raw === 'siswa' || raw === 'santri' || raw === 'anak' || raw === 'alumni') {
        return 'student'
    }
    if (raw === 'staff' || raw === 'teacher' || raw === 'guru' || raw === 'employee' || raw === 'pegawai') {
        return 'staff'
    }

    const rel = String(hubungan || '').trim().toLowerCase()
    if (['ayah', 'ibu', 'bapak', 'wali'].includes(rel)) {
        return 'parent'
    }

    return 'staff'
}

const ROLE_GRADIENT_MAP = {
    'staff-male': 'bg-gradient-to-br from-emerald-600 to-teal-700',
    'staff-female': 'bg-gradient-to-br from-teal-600 to-cyan-700',
    'parent-male': 'bg-gradient-to-br from-slate-700 to-emerald-800',
    'parent-female': 'bg-gradient-to-br from-purple-600 to-indigo-700',
    'student-male': 'bg-gradient-to-br from-sky-600 to-blue-700',
    'student-female': 'bg-gradient-to-br from-rose-500 to-pink-700',
}

/**
 * Returns { variant, gradient } when gender/hubungan is explicitly known in data, otherwise null.
 */
export function resolveIslamicAvatar({ gender, category, hubungan } = {}) {
    const normalizedGender = normalizeAvatarGender(gender, hubungan)
    if (!normalizedGender) return null

    const normalizedCategory = normalizeAvatarCategory(category, hubungan)
    const variant = `${normalizedCategory}-${normalizedGender}`
    return {
        variant,
        gradient: ROLE_GRADIENT_MAP[variant] || ROLE_GRADIENT_MAP['staff-male'],
    }
}

/**
 * Minimalist faceless SVG silhouettes (peci/kopiah for males, hijab/khimar for females).
 * Intentionally omits all facial features (no eyes, nose, mouth, or eyebrows).
 */
export default function IslamicAvatarIcon({ variant = 'staff-male', className = 'h-3/4 w-3/4 text-white' }) {
    if (variant === 'student-male') {
        return (
            <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className={className}>
                {/* Rounded student kopiah / peci */}
                <path
                    d="M11.5 13.8C11.5 10.7 14.3 8.8 18 8.8C21.7 8.8 24.5 10.7 24.5 13.8V15.3C24.5 15.8 24.1 16.2 23.6 16.2H12.4C11.9 16.2 11.5 15.8 11.5 15.3V13.8Z"
                    fill="currentColor"
                />
                {/* Faceless head silhouette */}
                <path
                    d="M12.3 16.7H23.7V18.8C23.7 22.1 21.2 24.6 18 24.6C14.8 24.6 12.3 22.1 12.3 18.8V16.7Z"
                    fill="currentColor"
                    fillOpacity="0.92"
                />
                {/* Student collar & shoulders */}
                <path
                    d="M7.2 33.2C7.8 28.4 12.1 26.2 18 26.2C23.9 26.2 28.2 28.4 28.8 33.2H7.2Z"
                    fill="currentColor"
                />
            </svg>
        )
    }

    if (variant === 'student-female') {
        return (
            <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className={className}>
                {/* School bergo / jilbab silhouette (faceless) */}
                <path
                    d="M18 7.5C13.2 7.5 10 11.2 10 16.2C10 20.5 8.8 24.4 7.4 29.2C7.1 30.3 7.8 31.4 8.9 31.7C11.7 32.5 14.8 33 18 33C21.2 33 24.3 32.5 27.1 31.7C28.2 31.4 28.9 30.3 28.6 29.2C27.2 24.4 26 20.5 26 16.2C26 11.2 22.8 7.5 18 7.5Z"
                    fill="currentColor"
                    fillOpacity="0.95"
                />
                {/* Smooth blank face contour framed inside jilbab */}
                <ellipse cx="18" cy="17.2" rx="4.6" ry="5.5" fill="currentColor" fillOpacity="0.28" />
            </svg>
        )
    }

    if (variant === 'staff-female' || variant === 'parent-female') {
        return (
            <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className={className}>
                {/* Adult khimar / draped hijab veil (faceless) */}
                <path
                    d="M18 6.8C12.9 6.8 9.6 10.6 9.6 15.8C9.6 21.1 7.8 25.8 6.5 31.2C6.3 32.1 6.9 33 7.8 33.2C11.1 33.7 14.5 34 18 34C21.5 34 24.9 33.7 28.2 33.2C29.1 33 29.7 32.1 29.5 31.2C28.2 25.8 26.4 21.1 26.4 15.8C26.4 10.6 23.1 6.8 18 6.8Z"
                    fill="currentColor"
                    fillOpacity="0.96"
                />
                {/* Inner hijab drape contour (blank face oval, zero features) */}
                <ellipse cx="18" cy="16.5" rx="4.7" ry="5.8" fill="currentColor" fillOpacity="0.26" />
                {variant === 'staff-female' && (
                    <path
                        d="M12.2 25.6C14 27.6 16 28.6 18 28.6C20 28.6 22 27.6 23.8 25.6"
                        stroke="currentColor"
                        strokeOpacity="0.35"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                    />
                )}
            </svg>
        )
    }

    // Default adult male: staff-male / parent-male (flat-top peci + collared shirt)
    return (
        <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className={className}>
            {/* Flat-top peci / songkok */}
            <path
                d="M11.6 11.2C11.6 9.5 12.6 8.6 14.2 8.6H21.8C23.4 8.6 24.4 9.5 24.4 11.2V14.6C24.4 15 24 15.4 23.6 15.4H12.4C12 15.4 11.6 15 11.6 14.6V11.2Z"
                fill="currentColor"
            />
            {/* Faceless head contour */}
            <path
                d="M12.2 16H23.8V18.4C23.8 21.8 21.3 24.4 18 24.4C14.7 24.4 12.2 21.8 12.2 18.4V16Z"
                fill="currentColor"
                fillOpacity="0.92"
            />
            {/* Koko / collared shoulders */}
            <path
                d="M6.4 33.4C7.1 28.2 11.7 26 18 26C24.3 26 28.9 28.2 29.6 33.4H6.4Z"
                fill="currentColor"
            />
        </svg>
    )
}

