import React from 'react'
import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react'
import { IconInput } from '@/components/ui/IconField'

const QUESTION_TYPE_LABELS = {
  pg: 'Pilihan Ganda',
  pilihan_ganda: 'Pilihan Ganda',
  benar_salah: 'Benar / Salah',
  menjodohkan: 'Menjodohkan',
  isian: 'Isian Singkat',
  isian_singkat: 'Isian Singkat',
  esai: 'Esai',
  essay: 'Esai',
}

export function formatQuestionTypeLabel(tipe) {
  const key = String(tipe || '').toLowerCase().trim()
  return QUESTION_TYPE_LABELS[key] || (tipe ? String(tipe).replace(/_/g, ' ') : 'Soal')
}

export function parsePenugasanQuestions(raw) {
  if (!raw) return null
  let parsed = raw
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!trimmed.startsWith('[')) return null
    try {
      parsed = JSON.parse(trimmed)
    } catch {
      return null
    }
  }
  if (!Array.isArray(parsed) || parsed.length === 0) return null
  const looksLikeQuestions = parsed.some(
    (item) => item && typeof item === 'object' && ('pertanyaan' in item || 'tipe' in item || 'opsi_a' in item || 'matchingPairs' in item)
  )
  return looksLikeQuestions ? parsed : null
}

export function parseStudentAnswers(raw) {
  if (!raw) return null
  let parsed = raw
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return null
    try {
      parsed = JSON.parse(trimmed)
    } catch {
      return null
    }
  }
  if (!parsed || typeof parsed !== 'object') return null
  if (Array.isArray(parsed)) {
    return parsed.length > 0 ? parsed : null
  }
  return Object.keys(parsed).length > 0 ? parsed : null
}

function tryParseJsonValue(val) {
  if (typeof val !== 'string') return val
  const trimmed = val.trim()
  if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    try {
      return JSON.parse(trimmed)
    } catch {
      return val
    }
  }
  return val
}

function formatAnswerDisplay(rawVal, question) {
  const val = tryParseJsonValue(rawVal)
  if (val === null || val === undefined || val === '') return '-'

  if (typeof val === 'object' && !Array.isArray(val)) {
    const pairs = Object.entries(val)
    if (pairs.length === 0) return '-'
    return pairs.map(([k, v]) => `${k} → ${v}`).join(' • ')
  }

  if (Array.isArray(val)) {
    return val
      .map((item) => {
        if (item && typeof item === 'object') {
          if ('kiri' in item && 'kanan' in item) return `${item.kiri} → ${item.kanan}`
          return Object.entries(item).map(([k, v]) => `${k}: ${v}`).join(', ')
        }
        return String(item)
      })
      .join(' • ')
  }

  const strVal = String(val).trim()
  if (question && (question.tipe === 'pg' || question.tipe === 'pilihan_ganda')) {
    const letter = strVal.toUpperCase()
    const optKey = `opsi_${letter.toLowerCase()}`
    if (question[optKey]) {
      return `${letter}. ${question[optKey]}`
    }
  }
  return strVal
}

function evaluateAnswerCorrectness(rawVal, question) {
  if (!question) return null
  const val = tryParseJsonValue(rawVal)
  const tipe = String(question.tipe || '').toLowerCase()

  if (tipe === 'menjodohkan' && Array.isArray(question.matchingPairs) && question.matchingPairs.length > 0) {
    if (!val || typeof val !== 'object') return false
    return question.matchingPairs.every((pair) => {
      const expected = String(pair.kanan ?? '').trim().toLowerCase()
      const actual = String(val[pair.kiri] ?? '').trim().toLowerCase()
      return expected !== '' && actual === expected
    })
  }

  if (question.kunci_jawaban !== undefined && question.kunci_jawaban !== null && String(question.kunci_jawaban).trim() !== '') {
    const expected = String(question.kunci_jawaban).trim().toLowerCase()
    const actual = String(val ?? '').trim().toLowerCase()
    return actual === expected
  }

  return null
}

export function PenugasanQuestionsPreview({ deskripsi, compact = false }) {
  const questions = parsePenugasanQuestions(deskripsi)
  if (!questions) {
    return (
      <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
        {deskripsi || 'Tidak ada deskripsi.'}
      </p>
    )
  }

  const totalPoin = questions.reduce((acc, q) => acc + (Number(q.poin) || 0), 0)

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
          <HelpCircle className="size-3.5" />
          Daftar Soal ({questions.length} Butir)
        </span>
        {totalPoin > 0 && (
          <span className="rounded-lg bg-emerald-100 dark:bg-emerald-950/80 px-2.5 py-0.5 text-[11px] font-black text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            Total {totalPoin} Poin
          </span>
        )}
      </div>

      <div className="space-y-2.5">
        {questions.map((q, idx) => {
          const options = ['a', 'b', 'c', 'd', 'e']
            .map((letter) => ({
              key: letter.toUpperCase(),
              text: q[`opsi_${letter}`],
            }))
            .filter((opt) => opt.text !== undefined && opt.text !== null && String(opt.text).trim() !== '')

          const matchingPairs = Array.isArray(q.matchingPairs)
            ? q.matchingPairs.filter((p) => p && (p.kiri || p.kanan))
            : []

          const kunciUpper = String(q.kunci_jawaban || '').trim().toUpperCase()

          return (
            <div
              key={idx}
              className="rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900/70 p-3 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-2 py-0.5 text-[10px] font-black text-white">
                    Soal {idx + 1}
                  </span>
                  <span className="rounded-lg bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 text-[10px] font-bold text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/60">
                    {formatQuestionTypeLabel(q.tipe)}
                  </span>
                  {q.tingkat_kesulitan && (
                    <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300 capitalize">
                      {q.tingkat_kesulitan}
                    </span>
                  )}
                </div>
                {q.poin !== undefined && q.poin !== '' && (
                  <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400">
                    {q.poin} Poin
                  </span>
                )}
              </div>

              <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-relaxed">
                {q.pertanyaan || '(Pertanyaan belum diisi)'}
              </p>

              {!compact && options.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
                  {options.map((opt) => {
                    const isKey = kunciUpper === opt.key
                    return (
                      <div
                        key={opt.key}
                        className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs border ${
                          isKey
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-600 text-emerald-900 dark:text-emerald-200 font-bold'
                            : 'bg-slate-50/70 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span
                          className={`inline-flex size-5 shrink-0 items-center justify-center rounded-md text-[10px] font-black ${
                            isKey ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {opt.key}
                        </span>
                        <span className="flex-1">{opt.text}</span>
                        {isKey && <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />}
                      </div>
                    )
                  })}
                </div>
              )}

              {!compact && options.length === 0 && q.kunci_jawaban && (
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="size-3.5" />
                  <span>Kunci Jawaban: {q.kunci_jawaban}</span>
                </div>
              )}

              {!compact && matchingPairs.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {matchingPairs.map((pair, pIdx) => (
                    <span
                      key={pIdx}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 px-2.5 py-1 text-xs font-bold text-emerald-900 dark:text-emerald-200"
                    >
                      <span>{pair.kiri}</span>
                      <span className="text-emerald-600 dark:text-emerald-400">→</span>
                      <span>{pair.kanan}</span>
                    </span>
                  ))}
                </div>
              )}

              {!compact && q.pembahasan && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-emerald-100 dark:border-emerald-900/50">
                  <strong className="text-slate-700 dark:text-slate-300">Pembahasan:</strong> {q.pembahasan}
                </p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function StudentAnswersPreview({ jawabanTeks, deskripsiSoal }) {
  const answers = parseStudentAnswers(jawabanTeks)
  if (!answers) {
    return (
      <p className="whitespace-pre-line leading-relaxed text-xs text-slate-700 dark:text-slate-300">
        {jawabanTeks}
      </p>
    )
  }

  const questions = parsePenugasanQuestions(deskripsiSoal) || []
  const entries = Array.isArray(answers)
    ? answers.map((val, idx) => [String(idx), val])
    : Object.entries(answers)

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
      {entries.map(([key, rawVal]) => {
        const numericIdx = Number(key)
        const isNumeric = !Number.isNaN(numericIdx) && String(numericIdx) === String(key)
        const question = isNumeric ? questions[numericIdx] : null
        const formattedAnswer = formatAnswerDisplay(rawVal, question)
        const isCorrect = evaluateAnswerCorrectness(rawVal, question)

        return (
          <div
            key={key}
            className="rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900/80 p-2.5 space-y-1"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black text-emerald-800 dark:text-emerald-300">
                {isNumeric ? `Soal ${numericIdx + 1}` : key}
              </span>
              {isCorrect === true && (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 dark:bg-emerald-950/80 px-1.5 py-0.5 text-[10px] font-black text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="size-3" /> Benar
                </span>
              )}
              {isCorrect === false && (
                <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 dark:bg-rose-950/80 px-1.5 py-0.5 text-[10px] font-black text-rose-700 dark:text-rose-300">
                  <XCircle className="size-3" /> Salah
                </span>
              )}
            </div>

            {question?.pertanyaan && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                {question.pertanyaan}
              </p>
            )}

            <p className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
              Jawaban: <span className="text-emerald-700 dark:text-emerald-300">{formattedAnswer}</span>
            </p>
          </div>
        )
      })}
    </div>
  )
}

export function PenugasanQuestionsEditor({ value, onChange }) {
  const questions = parsePenugasanQuestions(value)
  if (!questions) return null

  const updateQuestion = (index, patch) => {
    const next = questions.map((q, i) => (i === index ? { ...q, ...patch } : q))
    onChange(JSON.stringify(next))
  }

  const updateMatchingPair = (qIndex, pIndex, field, fieldVal) => {
    const target = questions[qIndex]
    const pairs = Array.isArray(target.matchingPairs) ? target.matchingPairs : []
    const nextPairs = pairs.map((p, i) => (i === pIndex ? { ...p, [field]: fieldVal } : p))
    updateQuestion(qIndex, { matchingPairs: nextPairs })
  }

  return (
    <div className="space-y-3 rounded-2xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/40 dark:bg-emerald-950/20 p-3.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black text-emerald-800 dark:text-emerald-300">
          Daftar Soal Terstruktur ({questions.length} Butir)
        </span>
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          Edit langsung tanpa format JSON mentah
        </span>
      </div>

      <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
        {questions.map((q, idx) => {
          const isPg = q.tipe === 'pg' || q.tipe === 'pilihan_ganda'
          const isTrueFalse = q.tipe === 'benar_salah'
          const isMatching = q.tipe === 'menjodohkan'

          return (
            <div
              key={idx}
              className="rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 p-3 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-lg bg-emerald-600 px-2 py-0.5 text-[10px] font-black text-white">
                    Soal {idx + 1}
                  </span>
                  <span className="rounded-lg bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 text-[10px] font-bold text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                    {formatQuestionTypeLabel(q.tipe)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Poin:</span>
                  <IconInput
                    type="number"
                    min="0"
                    value={q.poin ?? 0}
                    onChange={(e) => updateQuestion(idx, { poin: Number(e.target.value) || 0 })}
                    className="w-16 h-8 px-2 text-xs font-bold rounded-lg border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Pertanyaan
                </label>
                <IconInput
                  type="text"
                  value={q.pertanyaan || ''}
                  onChange={(e) => updateQuestion(idx, { pertanyaan: e.target.value })}
                  className="w-full h-9 px-3 text-xs font-bold rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100"
                />
              </div>

              {isPg && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {['a', 'b', 'c', 'd', 'e'].map((letter) => (
                    <div key={letter} className="flex items-center gap-1.5">
                      <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-emerald-100 dark:bg-emerald-900/70 text-[10px] font-black text-emerald-800 dark:text-emerald-200 uppercase">
                        {letter}
                      </span>
                      <IconInput
                        type="text"
                        placeholder={`Opsi ${letter.toUpperCase()}`}
                        value={q[`opsi_${letter}`] || ''}
                        onChange={(e) => updateQuestion(idx, { [`opsi_${letter}`]: e.target.value })}
                        className="w-full h-8 px-2.5 text-xs font-medium rounded-lg border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100"
                      />
                    </div>
                  ))}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">Kunci:</span>
                    <IconInput
                      type="text"
                      value={q.kunci_jawaban || ''}
                      onChange={(e) => updateQuestion(idx, { kunci_jawaban: e.target.value.toUpperCase() })}
                      className="w-20 h-8 px-2.5 text-xs font-black rounded-lg border-2 border-emerald-400 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 uppercase"
                    />
                  </div>
                </div>
              )}

              {isTrueFalse && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">Kunci Jawaban:</span>
                  {['Benar', 'Salah'].map((choice) => {
                    const active = String(q.kunci_jawaban || '').toLowerCase() === choice.toLowerCase()
                    return (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => updateQuestion(idx, { kunci_jawaban: choice })}
                        className={`px-3 py-1 rounded-lg text-xs font-black cursor-pointer transition-all ${
                          active
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-100'
                        }`}
                      >
                        {choice}
                      </button>
                    )
                  })}
                </div>
              )}

              {isMatching && Array.isArray(q.matchingPairs) && q.matchingPairs.length > 0 && (
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    Pasangan Menjodohkan
                  </span>
                  {q.matchingPairs.map((pair, pIdx) => (
                    <div key={pIdx} className="flex items-center gap-2">
                      <IconInput
                        type="text"
                        value={pair.kiri || ''}
                        onChange={(e) => updateMatchingPair(idx, pIdx, 'kiri', e.target.value)}
                        className="flex-1 h-8 px-2.5 text-xs font-medium rounded-lg border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-950"
                      />
                      <span className="text-xs font-black text-emerald-600">→</span>
                      <IconInput
                        type="text"
                        value={pair.kanan || ''}
                        onChange={(e) => updateMatchingPair(idx, pIdx, 'kanan', e.target.value)}
                        className="flex-1 h-8 px-2.5 text-xs font-medium rounded-lg border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-950"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

