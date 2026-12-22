#!/usr/bin/env node
/**
 * SIMSIT Principal UI/UX & Anti-Hardcode Quality Gate
 * Jalankan: npm run audit:ui
 *
 * Cakupan:
 *  - Aturan UI/UX (pastel, avatar polos, <select> native, window.alert/confirm, teks Inggris mentah): seluruh 161 halaman di src/pages/
 *  - Aturan Anti-Hardcode & Keamanan (mock array, KPI statis, tahun/T.A. statis, jenjang statis, WA statis, brand statis, dangerouslySetInnerHTML): SELURUH src/ (pages, components, layouts, utils, stores, services, hooks)
 */
import fs from 'node:fs'
import path from 'node:path'

const SRC_DIR = path.resolve(process.cwd(), 'src')
const PAGES_DIR = path.resolve(process.cwd(), 'src/pages')
const COMPONENTS_DIR = path.resolve(process.cwd(), 'src/components')
const LAYOUTS_DIR = path.resolve(process.cwd(), 'src/layouts')
const COLORS = '(?:emerald|teal|sky|cyan|blue|indigo|violet|purple|amber|yellow|orange|rose|red|pink)'

const PASTEL_AND_AVATAR_RULES = [
  {
    name: 'plain_avatar',
    message: 'Gunakan <PersonAvatar> bukan <AvatarFallback> inisial polos',
    regex: /<AvatarFallback\b/,
    skip: (line, rel) => rel === 'src/components/ui/avatar.jsx',
  },
  {
    name: 'pastel_tw',
    message: 'Hindari latar pastel bg-*-50/100 (gunakan solid kontras tinggi atau bg-[#F2FBF7])',
    regex: new RegExp(`(?<!hover:)(?<!dark:hover:)(?<!dark:)(?<!from-)(?<!to-)(?<!via-)\\bbg-${COLORS}-(?:50|100)(?:/\\d+)?\\b`),
  },
  {
    name: 'pastel_hex',
    message: 'Hindari hex pastel (gunakan solid kontras tinggi)',
    regex: /(?<!from-)(?<!via-)(?<!to-)bg-\[#(?:D1FAE5|E0F2FE|E0E7FF|F3E8FF|CCFBF1|FEF3C7|FFE4E6|EDE9FE|DCFCE7)\]/,
  },
  {
    name: 'pale_badge_mint',
    message: 'Badge/pill tidak boleh berlatar pucat bg-[#F2FBF7] (gunakan solid bg-{color}-600 text-white)',
    regex: new RegExp(`\\bbg-\\[#F2FBF7\\][^"'\`]*\\btext-${COLORS}-(?:600|700|800|900)\\b`),
    skip: (line) => !/\b(?:rounded-full|px-1\.5\s+py-0\.5|px-2\s+py-0\.5|px-2\.5\s+py-0\.5|px-2\.5\s+py-1|px-2\s+py-1|px-3\s+py-1)\b/.test(line) || /\b(?:blur-|pointer-events-none|p-4|p-5|p-6|py-4|py-5|py-6|grid\b|space-y-|rounded-2xl|rounded-3xl|rounded-\[2|min-h-|w-full\s+border-2|file:bg-|hover:bg-)\b/.test(line),
  },
]

const PAGE_UI_RULES = [
  {
    name: 'native_select',
    message: 'Gunakan HeroUiFilterSelect / HeroUiModalSelect bukan <select> native',
    regex: /<select\b/,
  },
  {
    name: 'native_date_input',
    message: 'Gunakan komponen <DatePicker> bukan input type="date" native',
    regex: /type=["']date["']/,
  },
  {
    name: 'window_dialog',
    message: 'Gunakan AppModal / toast bukan window.alert/confirm',
    regex: /\bwindow\.(?:alert|confirm)\b/,
  },
  {
    name: 'english_ui',
    message: 'Gunakan Bahasa Indonesia (bukan label Inggris mentah)',
    regex: />[^<{]*\b(?:Reset Filter|Fullday School|FINAL VALIDATED|Exam Blueprint|Total Record:)\b[^<{]*</,
  },
]

const GLOBAL_ANTI_HARDCODE_RULES = [
  {
    name: 'mock_array',
    message: 'Dilarang hardcode array mock/dummy',
    regex: /\bconst\s+(?:DEFAULT_|MOCK_|DUMMY_|SAMPLE_)[A-Z0-9_]+\s*=\s*\[\s*\{/,
    skip: (line, rel) => /ImportModal\.jsx$/.test(rel),
  },
  {
    name: 'hardcoded_kpi_pct',
    message: 'Dilarang hardcode persentase KPI statis (hitung dari data nyata)',
    regex: /\b(?:badge|tag|subtitle|subtext|percent)\s*[:=]\s*["'](?:\+?\d+(?:\.\d+)?%[^"']*|Target\s+\d+%[^"']*)["']/,
  },
  {
    name: 'hardcoded_year_ta',
    message: 'Dilarang hardcode tahun/T.A. statis (gunakan new Date().getFullYear() atau getActiveAcademicYear())',
    regex: /["'`](?:(?:T\.?A\.?\s*|Tahun\s+(?:Ajaran\s+)?)?202[3-8](?:\s*\/\s*202[4-9])?)["'`]/,
    skip: (line) => /\b(?:placeholder|sample\d*|example|contoh|template)\b/i.test(line),
  },
  {
    name: 'hardcoded_unit_list',
    message: 'Dilarang hardcode array daftar unit/jenjang statis (ambil dari API / database)',
    regex: /\[\s*["'](?:TKIT|TAUD|SDIT|SMPIT|SMAIT|PONPES|MIT)[\w\s-]*["']\s*,/,
    skip: (line) => /\b(?:placeholder|sample\d*|example|contoh)\b/i.test(line),
  },
  {
    name: 'hardcoded_wa_phone',
    message: 'Dilarang hardcode nomor WhatsApp helpdesk (ambil dari pengaturanStore)',
    regex: /wa\.me\/\d{8,}/,
  },
  {
    name: 'hardcoded_brand',
    message: 'Dilarang hardcode brand statis "Dareliman Edu" (gunakan pengaturanStore.application_name)',
    regex: /\bDareliman\s+Edu\b/i,
  },
  {
    name: 'dangerous_html',
    message: 'Hindari dangerouslySetInnerHTML tanpa sanitasi (risiko XSS)',
    regex: /dangerouslySetInnerHTML/,
  },
]

function walk(dir, list = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, list)
    else if (/\.(?:jsx?|tsx?)$/.test(entry.name)) list.push(full)
  }
  return list
}

const allSrcFiles = walk(SRC_DIR)
const pageFiles = walk(PAGES_DIR).filter((f) => f.endsWith('.jsx'))
const uiFiles = [
  ...pageFiles,
  ...walk(COMPONENTS_DIR).filter((f) => f.endsWith('.jsx')),
  ...walk(LAYOUTS_DIR).filter((f) => f.endsWith('.jsx')),
]
const violations = []

function scanFiles(files, rules) {
  for (const file of files) {
    const rel = path.relative(process.cwd(), file)
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/)
    lines.forEach((line, idx) => {
      const trimmed = line.trim()
      if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) return
      for (const rule of rules) {
        if (rule.skip && rule.skip(line, rel)) continue
        if (rule.regex.test(line)) {
          violations.push({
            rule: rule.name,
            file: rel,
            line: idx + 1,
            message: rule.message,
            snippet: trimmed.slice(0, 110),
          })
        }
      }
    })
  }
}

scanFiles(uiFiles, PASTEL_AND_AVATAR_RULES)
scanFiles(pageFiles, PAGE_UI_RULES)
scanFiles(allSrcFiles, GLOBAL_ANTI_HARDCODE_RULES)

console.log(`\n[SIMSIT UI/UX & Anti-Hardcode Gate] Memindai ${uiFiles.length} file UI (pages/components/layouts) + ${allSrcFiles.length} file seluruh src/...`)
if (violations.length === 0) {
  console.log('✅ PASS — 0 pelanggaran di seluruh src/ (0 pastel & 0 avatar polos di pages/components/layouts, 0 hardcode KPI/tahun/jenjang/WA/brand/mock/XSS di seluruh src/).\n')
  process.exit(0)
}

console.error(`❌ FAIL — Ditemukan ${violations.length} pelanggaran:\n`)
for (const v of violations.slice(0, 50)) {
  console.error(`  [${v.rule}] ${v.file}:${v.line} — ${v.message}`)
  console.error(`    > ${v.snippet}`)
}
if (violations.length > 50) {
  console.error(`\n  ... dan ${violations.length - 50} pelanggaran lainnya.`)
}
process.exit(1)
