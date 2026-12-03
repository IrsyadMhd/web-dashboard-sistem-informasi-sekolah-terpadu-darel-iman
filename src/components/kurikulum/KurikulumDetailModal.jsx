import React from 'react'
import {
 X,
 BookOpen,
 Building2,
 Calendar,
 Tag,
 CheckCircle,
 XCircle,
 User,
 Clock,
 FileText,
 ShieldAlert,
 ListChecks,
} from 'lucide-react'
import AppModal from '../app/AppModal'

export default function KurikulumDetailModal({ isOpen, onClose, data }) {
 if (!isOpen || !data) return null

 const isTerhapus = !!data.deleted_at

 return (
 <AppModal
 isOpen={isOpen}
 onClose={onClose}
 title={data.nama_kurikulum}
 subtitle={`Kode: ${data.kode_kurikulum}`}
 icon={<BookOpen className="h-5 w-5" />}
 maxWidth="max-w-2xl"
 footer={
 <div className="flex w-full justify-end">
 <button
 type="button"
 onClick={onClose}
 className="h-9.5 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-slate-300 dark:border-slate-700"
 >
 <X className="size-4" strokeWidth={2} />
 <span>Tutup</span>
 </button>
 </div>
 }
 >
 <div className="space-y-6 text-xs text-slate-700 dark:text-slate-200">
 {/* Status Banner */}
 <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-emerald-200/80 dark:border-emerald-800/60">
 <div className="flex items-center gap-3">
 {isTerhapus ? (
 <div className="p-2 rounded-xl bg-rose-100 text-rose-700">
 <ShieldAlert className="w-5 h-5" />
 </div>
 ) : data.status ? (
 <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
 <CheckCircle className="w-5 h-5" />
 </div>
 ) : (
 <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
 <XCircle className="w-5 h-5" />
 </div>
 )}

 <div>
 <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
 Status Operasional
 </p>
 <h4 className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
 {isTerhapus ? 'Terhapus (Soft Deleted)' : data.status ? 'Berlaku & Aktif' : 'Nonaktif'}
 </h4>
 </div>
 </div>

 <div className="flex items-center gap-2 flex-wrap">
 <span className="px-3 py-1 rounded-lg font-bold bg-emerald-50 text-emerald-800 border border-emerald-200/80 dark:border-emerald-800/60">
 {data.jenis_kurikulum}
 </span>
 <span className="px-2.5 py-1 rounded-lg font-bold bg-slate-100 text-slate-700 uppercase border border-emerald-200/80 dark:border-emerald-800/60">
 {data.jenjang}
 </span>
 <span className="px-2.5 py-1 rounded-lg font-bold bg-sky-50 text-sky-800 uppercase border border-sky-200">
 {data.program_type || 'fullday'}
 </span>
 <span className="px-2.5 py-1 rounded-lg font-black bg-slate-100 text-slate-700 uppercase border border-slate-200">
 {data.approval_status === 'approved' ? 'Disahkan' : data.approval_status === 'submitted' ? 'Diajukan' : (data.approval_status || 'Draft')}
 </span>
 </div>
 </div>

 {/* Details Grid */}
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 {/* Unit Pendidikan */}
 <div className="p-4 rounded-xl bg-white dark:bg-[#182232] border border-emerald-200/80 dark:border-emerald-800/60 shadow-xs space-y-1">
 <div className="flex items-center gap-2 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
 <Building2 className="w-3.5 h-3.5 text-emerald-600" />
 Unit Pendidikan
 </div>
 <p className="font-extrabold text-slate-900 dark:text-white text-sm">{data.unit_pendidikan_nama || '-'}</p>
 </div>

 {/* Tahun Ajaran */}
 <div className="p-4 rounded-xl bg-white dark:bg-[#182232] border border-emerald-200/80 dark:border-emerald-800/60 shadow-xs space-y-1">
 <div className="flex items-center gap-2 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
 <Calendar className="w-3.5 h-3.5 text-emerald-600" />
 Tahun Ajaran & Semester
 </div>
 <p className="font-extrabold text-slate-900 dark:text-white text-sm">
 {data.tahun_ajaran_nama || '-'} {data.semester_nama ? `(${data.semester_nama})` : ''}
 </p>
 </div>

 {/* Tanggal Mulai */}
 <div className="p-4 rounded-xl bg-white dark:bg-[#182232] border border-emerald-200/80 dark:border-emerald-800/60 shadow-xs space-y-1">
 <div className="flex items-center gap-2 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
 <Clock className="w-3.5 h-3.5 text-emerald-600" />
 Mulai Berlaku
 </div>
 <p className="font-bold text-slate-800 dark:text-slate-200 text-xs">{data.tanggal_mulai || '-'}</p>
 </div>

 {/* Tanggal Selesai */}
 <div className="p-4 rounded-xl bg-white dark:bg-[#182232] border border-emerald-200/80 dark:border-emerald-800/60 shadow-xs space-y-1">
 <div className="flex items-center gap-2 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
 <Clock className="w-3.5 h-3.5 text-slate-400" />
 Selesai Berlaku
 </div>
 <p className="font-bold text-slate-800 dark:text-slate-200 text-xs">{data.tanggal_selesai || 'Sampai Sekarang'}</p>
 </div>
 </div>

 {/* Rincian Mata Pelajaran */}
 <div className="p-4 rounded-2xl bg-emerald-50/30 dark:bg-slate-900/40 border-2 border-[#b6f6d9] dark:border-emerald-700/80 space-y-3">
 <div className="flex items-center justify-between gap-2">
 <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 font-black uppercase tracking-wider text-[10px]">
 <ListChecks className="w-4 h-4 text-emerald-600" />
 <span>Rincian Mata Pelajaran</span>
 </div>
 <span className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white text-[10px] font-black">
 {Array.isArray(data.subjects) ? data.subjects.length : (data.subjects_count ?? 0)} Mapel
 </span>
 </div>

 {Array.isArray(data.subjects) && data.subjects.length > 0 ? (
 <div className="max-h-48 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
 {data.subjects.map((subject) => (
 <div
 key={subject.id}
 className="p-2.5 rounded-xl bg-white dark:bg-[#182232] border-2 border-[#b6f6d9] dark:border-emerald-700/70 flex flex-col gap-0.5"
 >
 <span className="font-extrabold text-slate-900 dark:text-white text-xs truncate">
 {subject.nama_mapel}
 </span>
 <div className="flex items-center gap-1.5 text-[10px] font-bold">
 {subject.kode_mapel && (
 <span className="font-mono text-emerald-700 dark:text-emerald-300">{subject.kode_mapel}</span>
 )}
 {subject.kelompok_mapel && (
 <span className="text-slate-500 dark:text-slate-400">• {subject.kelompok_mapel}</span>
 )}
 </div>
 </div>
 ))}
 </div>
 ) : (
 <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
 Belum ada mata pelajaran yang ditautkan ke kurikulum ini.
 </p>
 )}
 </div>

 {/* Deskripsi */}
 {data.deskripsi && (
 <div className="p-4 rounded-xl bg-slate-50/70 border border-emerald-200/80 dark:border-emerald-800/60 space-y-1.5">
 <div className="flex items-center gap-2 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
 <FileText className="w-3.5 h-3.5 text-emerald-600" />
 Deskripsi Kurikulum
 </div>
 <p className="text-slate-700 leading-relaxed font-medium">{data.deskripsi}</p>
 </div>
 )}

 {/* Audit Log Box */}
 <div className="p-4 rounded-xl bg-emerald-50/40 border border-emerald-200/80 dark:border-emerald-800/60 space-y-3">
 <h5 className="font-bold text-emerald-900 text-xs flex items-center gap-2 uppercase tracking-wider">
 <User className="w-4 h-4 text-emerald-700" /> Informasi Audit Log
 </h5>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
 <div>
 <span className="text-slate-400 font-semibold block">Dibuat oleh:</span>
 <span className="font-bold text-slate-800">{data.creator_name || 'Sistem / Admin'}</span>
 <span className="text-slate-400 block text-[10px]">{data.created_at || '-'}</span>
 </div>
 <div>
 <span className="text-slate-400 font-semibold block">Terakhir diperbarui:</span>
 <span className="font-bold text-slate-800">{data.updater_name || '-'}</span>
 <span className="text-slate-400 block text-[10px]">{data.updated_at || '-'}</span>
 </div>
 </div>
 </div>
 </div>
 </AppModal>
 )
}
