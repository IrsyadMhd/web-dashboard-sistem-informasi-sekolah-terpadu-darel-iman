import React, { useMemo, useState } from 'react';
import { HeroUiHeader } from '../../components/ui/HeroUiHeader';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  History,
  Lock,
  Pencil,
  Settings2,
  ShieldCheck,
  Store,
  Unlock,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import api from '@/services/api';
import useDebounce from '@/hooks/useDebounce';
import { KpiStatCard, KpiStatGrid } from '@/components/app';
import AppBreadcrumb from '@/components/app/AppBreadcrumb';
import AppDataTable from '@/components/app/AppDataTable';
import PageToolbarActions from '@/components/app/PageToolbarActions';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogBody,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { IconInput, IconTextarea } from '@/components/ui/IconField'
import AppModal from '@/components/app/AppModal'
import PageContainer from '../../components/app/PageContainer'

const formatRupiah = (amount) =>
  `Rp ${Number(amount || 0).toLocaleString('id-ID')}`;

export default function WalletGovernancePage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('requests');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);

  // Modal states
  const [editingStudent, setEditingStudent] = useState(null);
  const [studentDailyLimit, setStudentDailyLimit] = useState('');
  const [studentPerTxLimit, setStudentPerTxLimit] = useState('');
  const [studentFrozen, setStudentFrozen] = useState(false);
  const [studentFrozenReason, setStudentFrozenReason] = useState('');

  const [reviewingReq, setReviewingReq] = useState(null);
  const [reviewNotes, setReviewNotes] = useState('');

  const [editingUnit, setEditingUnit] = useState(null);
  const [unitForm, setUnitForm] = useState({
    is_wallet_active: true,
    default_daily_limit: 25000,
    default_per_tx_limit: '',
    allow_parent_limit_request: true,
  });

  const { data: requestsRes, isLoading: loadingRequests, isFetching: fetchingRequests } = useQuery({
    queryKey: ['wallet-governance', 'limit-requests'],
    queryFn: async () => (await api.get('/wallet-governance/limit-requests?status=ALL')).data,
  });

  const { data: studentsRes, isLoading: loadingStudents, isFetching: fetchingStudents } = useQuery({
    queryKey: ['wallet-governance', 'students', debouncedSearch],
    queryFn: async () =>
      (await api.get('/wallet-governance/students', { params: { search: debouncedSearch, per_page: 10 } })).data,
  });

  const { data: unitsRes, isLoading: loadingUnits, isFetching: fetchingUnits } = useQuery({
    queryKey: ['wallet-governance', 'unit-settings'],
    queryFn: async () => (await api.get('/wallet-governance/unit-settings')).data,
  });

  const { data: txRes, isLoading: loadingTx, isFetching: fetchingTx } = useQuery({
    queryKey: ['wallet-governance', 'transactions'],
    queryFn: async () => (await api.get('/wallet-governance/transactions')).data,
  });

  const requests = requestsRes?.data || [];
  const students = useMemo(
    () =>
      (studentsRes?.data || []).map((st) => ({
        ...st,
        effective_daily_limit: st.limits?.effective_daily_limit ?? 0,
        spent_today: st.limits?.spent_today ?? 0,
        is_frozen: st.limits?.is_frozen ? 1 : 0,
      })),
    [studentsRes?.data]
  );
  const unitSettings = unitsRes?.data || [];
  const transactions = txRes?.data || [];

  const pendingCount = useMemo(
    () => requests.filter((r) => r.status === 'PENDING').length,
    [requests]
  );

  const isRefreshing = fetchingRequests || fetchingStudents || fetchingUnits || fetchingTx;

  const reviewMutation = useMutation({
    mutationFn: async ({ id, decision, notes }) =>
      (await api.post(`/wallet-governance/limit-requests/${id}/review`, { decision, review_notes: notes })).data,
    onSuccess: (res) => {
      toast.success(res?.message || 'Verifikasi berhasil disimpan.');
      setReviewingReq(null);
      setReviewNotes('');
      queryClient.invalidateQueries({ queryKey: ['wallet-governance'] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Gagal memproses verifikasi.'),
  });

  const studentLimitMutation = useMutation({
    mutationFn: async ({ studentId, payload }) =>
      (await api.put(`/wallet-governance/students/${studentId}/limit`, payload)).data,
    onSuccess: (res) => {
      toast.success(res?.message || 'Batas belanja siswa diperbarui.');
      setEditingStudent(null);
      queryClient.invalidateQueries({ queryKey: ['wallet-governance'] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Gagal memperbarui batas siswa.'),
  });

  const unitSettingMutation = useMutation({
    mutationFn: async ({ unitId, payload }) =>
      (await api.put(`/wallet-governance/unit-settings/${unitId}`, payload)).data,
    onSuccess: (res) => {
      toast.success(res?.message || 'Aturan unit berhasil disimpan.');
      setEditingUnit(null);
      queryClient.invalidateQueries({ queryKey: ['wallet-governance'] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Gagal menyimpan aturan unit.'),
  });

  const resetPinMutation = useMutation({
    mutationFn: async ({ studentId }) =>
      (await api.post(`/wallet-governance/students/${studentId}/reset-pin`, {})).data,
    onSuccess: (res) => {
      toast.success(res?.message || 'PIN belanja siswa berhasil direset & kunci dibuka.');
      queryClient.invalidateQueries({ queryKey: ['wallet-governance'] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Gagal mereset PIN belanja siswa.'),
  });

  const openEditStudent = (row) => {
    setEditingStudent(row);
    setStudentDailyLimit(
      row.limits?.student_daily_limit_override !== null && row.limits?.student_daily_limit_override !== undefined
        ? String(row.limits.student_daily_limit_override)
        : ''
    );
    setStudentPerTxLimit(
      row.limits?.student_per_tx_limit_override !== null && row.limits?.student_per_tx_limit_override !== undefined
        ? String(row.limits.student_per_tx_limit_override)
        : ''
    );
    setStudentFrozen(Boolean(row.limits?.is_frozen));
    setStudentFrozenReason(row.limits?.frozen_reason || '');
  };

  const openEditUnit = (unit) => {
    setEditingUnit(unit);
    setUnitForm({
      is_wallet_active: Boolean(unit.is_wallet_active),
      default_daily_limit: unit.default_daily_limit ?? 25000,
      default_per_tx_limit: unit.default_per_tx_limit ?? '',
      allow_parent_limit_request: Boolean(unit.allow_parent_limit_request),
      require_pin: unit.require_pin !== undefined ? Boolean(unit.require_pin) : true,
      pin_free_max_amount: unit.pin_free_max_amount ?? 0,
      max_pin_attempts: unit.max_pin_attempts ?? 5,
      pin_lock_minutes: unit.pin_lock_minutes ?? 15,
    });
  };

  const requestColumns = [
    {
      key: 'student_name',
      label: 'Siswa / Kelas',
      sortable: true,
      render: (req) => (
        <div>
          <div className="font-bold text-slate-800 dark:text-slate-100">{req.student_name}</div>
          <div className="text-[11px] text-slate-500">
            {req.student_nis} • {req.class_name} ({req.unit_name})
          </div>
        </div>
      ),
    },
    {
      key: 'requester_name',
      label: 'Pemohon',
      sortable: true,
      render: (req) => <span className="font-semibold text-slate-700 dark:text-slate-300">{req.requester_name}</span>,
    },
    {
      key: 'requested_daily_limit',
      label: 'Usulan Limit/Hari',
      sortable: true,
      render: (req) => <span className="font-black text-emerald-700 dark:text-emerald-400">{formatRupiah(req.requested_daily_limit)}</span>,
    },
    {
      key: 'reason',
      label: 'Alasan',
      render: (req) => <span className="text-slate-600 dark:text-slate-400">{req.reason || '-'}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (req) => (
        <Badge
          color={req.status === 'APPROVED' ? 'success' : req.status === 'REJECTED' ? 'error' : 'warning'}
          size="sm"
        >
          {req.status}
        </Badge>
      ),
    },
  ];

  const studentColumns = [
    {
      key: 'full_name',
      label: 'Siswa',
      sortable: true,
      render: (st) => (
        <div>
          <div className="font-bold text-slate-800 dark:text-slate-100">{st.full_name}</div>
          <div className="text-[11px] text-slate-500">
            {st.nis} • {st.class_name} ({st.unit_name})
          </div>
        </div>
      ),
    },
    {
      key: 'balance',
      label: 'Saldo',
      sortable: true,
      render: (st) => <span className="font-black text-emerald-700 dark:text-emerald-400">{formatRupiah(st.balance)}</span>,
    },
    {
      key: 'effective_daily_limit',
      label: 'Batas Harian Efektif',
      sortable: true,
      render: (st) => (
        <div>
          <div className="font-bold text-slate-800 dark:text-slate-100">{formatRupiah(st.limits?.effective_daily_limit)}</div>
          <div className="text-[10px] text-slate-500">
            {st.limits?.student_daily_limit_override !== null ? 'Custom Siswa' : 'Mengikuti Default Unit'}
          </div>
        </div>
      ),
    },
    {
      key: 'spent_today',
      label: 'Terpakai Hari Ini',
      sortable: true,
      render: (st) => <span className="font-semibold text-slate-700 dark:text-slate-300">{formatRupiah(st.limits?.spent_today)}</span>,
    },
    {
      key: 'is_frozen',
      label: 'Status',
      sortable: true,
      render: (st) =>
        st.limits?.is_frozen ? (
          <Badge color="error" size="sm">Dibekukan</Badge>
        ) : (
          <Badge color="success" size="sm">Aktif</Badge>
        ),
    },
  ];

  const txColumns = [
    {
      key: 'transacted_at',
      label: 'Waktu',
      sortable: true,
      render: (tx) => (
        <span className="text-slate-500">
          {tx.transacted_at ? new Date(tx.transacted_at).toLocaleString('id-ID') : '-'}
        </span>
      ),
    },
    {
      key: 'student_name',
      label: 'Siswa',
      sortable: true,
      render: (tx) => (
        <div>
          <div className="font-bold text-slate-800 dark:text-slate-100">{tx.student_name}</div>
          <div className="text-[11px] text-slate-500">{tx.class_name}</div>
        </div>
      ),
    },
    {
      key: 'type',
      label: 'Jenis / Metode',
      sortable: true,
      render: (tx) => (
        <Badge color={tx.direction === 'CREDIT' ? 'success' : 'warning'} size="sm">
          {tx.type} {tx.scan_method ? `• ${tx.scan_method}` : ''}
        </Badge>
      ),
    },
    {
      key: 'description',
      label: 'Keterangan',
      render: (tx) => <span className="text-slate-600 dark:text-slate-300">{tx.description}</span>,
    },
    {
      key: 'amount',
      label: 'Nominal',
      sortable: true,
      render: (tx) => (
        <span className={`font-black ${tx.direction === 'CREDIT' ? 'text-emerald-600' : 'text-rose-600'}`}>
          {tx.direction === 'CREDIT' ? '+' : '-'} {formatRupiah(tx.amount)}
        </span>
      ),
    },
    {
      key: 'balance_after',
      label: 'Saldo Akhir',
      sortable: true,
      render: (tx) => <span className="font-bold text-slate-800 dark:text-slate-100">{formatRupiah(tx.balance_after)}</span>,
    },
  ];

  return (
    <PageContainer maxW="7xl" className="space-y-6 pb-12">
      {/* 1. BREADCRUMB */}
      <AppBreadcrumb
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Keuangan & Koperasi' },
          { label: 'Dompet & Batas Belanja' },
        ]}
      />

      {/* 2. MODERN HERO CARD HEADER (HEROUI STYLE) */}
      <HeroUiHeader
        title="Dompet Belanja & Koperasi Siswa"
        description="Pengaturan batas belanja unit pendidikan, batas per siswa (Wali Kelas), dan verifikasi pengajuan orang tua."
        icon={Wallet}
        roleBadge="MODUL KEUANGAN & KOPERASI"
        chips={['Integrasi SIPDEI & QR/RFID']}
        actions={
          <PageToolbarActions
            onRefresh={() => queryClient.invalidateQueries({ queryKey: ['wallet-governance'] })}
            refreshing={isRefreshing}
          />
        }
      />

      {/* 3. MASTER STATS GRID (4 KPI CARDS) */}
      <KpiStatGrid columns={4}>
        <KpiStatCard
          icon={ShieldCheck}
          title="Verifikasi Limit Ortu"
          value={pendingCount}
          subtitle="Menunggu persetujuan pihak sekolah"
          badge={pendingCount > 0 ? 'Perlu Review' : 'Aman'}
          tone="amber"
          onClick={() => setActiveTab('requests')}
        />
        <KpiStatCard
          icon={Users}
          title="Dompet Siswa Terdaftar"
          value={students.length}
          subtitle="Siswa aktif dalam cakupan akses"
          badge="Aktif"
          tone="emerald"
          onClick={() => setActiveTab('students')}
        />
        <KpiStatCard
          icon={Settings2}
          title="Unit Pendidikan"
          value={unitSettings.length}
          subtitle="Aturan default limit harian unit"
          badge="Terhubung"
          tone="teal"
          onClick={() => setActiveTab('units')}
        />
        <KpiStatCard
          icon={Store}
          title="Riwayat Transaksi"
          value={transactions.length}
          subtitle="Top up SIPDEI & belanja koperasi"
          badge="Realtime"
          tone="sky"
          onClick={() => setActiveTab('transactions')}
        />
      </KpiStatGrid>

      {/* 4. SEGMENTED TABS */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-emerald-200/80 bg-[#F2FBF7] p-1 shadow-2xs dark:border-emerald-800/60 dark:bg-emerald-950/40">
        {[
          { id: 'requests', label: 'Verifikasi Pengajuan Ortu', icon: ShieldCheck, count: pendingCount },
          { id: 'students', label: 'Batas Per Siswa', icon: Users },
          { id: 'units', label: 'Aturan Unit (Kepsek/TU)', icon: Settings2 },
          { id: 'transactions', label: 'Mutasi & Koperasi', icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={
                active
                  ? 'flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-black text-white shadow-xs transition-all active:scale-95'
                  : 'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black text-slate-600 transition-all hover:bg-emerald-100/60 hover:text-emerald-700 dark:text-slate-300 dark:hover:bg-slate-800'
              }
            >
              <Icon className="size-4" />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span
                  className={
                    active
                      ? 'rounded-md bg-white px-1.5 py-0.5 text-[10px] font-black text-emerald-800'
                      : 'rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-black text-white dark:bg-emerald-900/80 dark:text-emerald-200'
                  }
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Verifikasi Pengajuan Orang Tua */}
      {activeTab === 'requests' && (
        <AppDataTable
          title="Pengajuan Perubahan Batas Belanja Orang Tua"
          description="Perubahan batas harian dari orang tua baru berlaku setelah diverifikasi oleh Kepala Sekolah, TU, atau Wali Kelas."
          icon={ShieldCheck}
          countLabel={`${requests.length} Pengajuan`}
          columns={requestColumns}
          data={requests}
          isLoading={loadingRequests}
          clientPagination
          extraItems={(req) => [
            {
              label: req.status === 'PENDING' ? 'Verifikasi Pengajuan' : 'Lihat Detail Pengajuan',
              icon: ShieldCheck,
              onClick: () => {
                setReviewingReq(req);
                setReviewNotes(req.review_notes || '');
              },
            },
          ]}
          emptyTitle="Belum Ada Pengajuan"
          emptyDescription="Belum ada pengajuan batas belanja dari orang tua."
        />
      )}

      {/* Tab 2: Batas Per Siswa */}
      {activeTab === 'students' && (
        <AppDataTable
          title="Saldo & Batas Belanja Per Siswa"
          description="Wali kelas & sekolah dapat mengatur batas harian khusus per anak atau membekukan dompet sementara."
          icon={Users}
          countLabel={`${students.length} Siswa`}
          keyField="student_id"
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Cari nama atau NIS siswa..."
          columns={studentColumns}
          data={students}
          isLoading={loadingStudents}
          clientPagination
          onEdit={openEditStudent}
          emptyTitle="Siswa Tidak Ditemukan"
          emptyDescription="Tidak ada siswa yang sesuai dengan pencarian Anda."
        />
      )}

      {/* Tab 3: Aturan Unit */}
      {activeTab === 'units' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {loadingUnits ? (
            <div className="col-span-full py-8 text-center text-xs text-slate-400">Memuat pengaturan unit...</div>
          ) : (
            unitSettings.map((u) => (
              <div
                key={u.unit_id}
                className="rounded-2xl border-2 border-[#b6f6d9] bg-white p-5 shadow-xs dark:border-emerald-800/60 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-black text-slate-800 dark:text-slate-100">{u.unit_name}</h3>
                    <p className="text-xs text-slate-500">Kode Unit: {u.unit_code || '-'}</p>
                  </div>
                  <Badge color={u.is_wallet_active ? 'success' : 'error'} size="sm">
                    {u.is_wallet_active ? 'Dompet Aktif' : 'Nonaktif'}
                  </Badge>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-emerald-200/70 bg-[#F2FBF7] p-3.5 text-xs dark:border-emerald-800/40 dark:bg-emerald-950/30">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-500">Default Limit Harian</div>
                    <div className="mt-0.5 text-sm font-black text-emerald-700 dark:text-emerald-400">
                      {formatRupiah(u.default_daily_limit)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-500">Limit Per Transaksi</div>
                    <div className="mt-0.5 text-sm font-black text-slate-800 dark:text-slate-100">
                      {u.default_per_tx_limit ? formatRupiah(u.default_per_tx_limit) : 'Tidak Dibatasi'}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500">
                    <span>Pengajuan Ortu: {u.allow_parent_limit_request ? 'Diizinkan' : 'Ditutup'}</span>
                    <span>•</span>
                    <span>
                      PIN Koperasi: {u.require_pin === false ? 'Opsional' : u.pin_free_max_amount > 0 ? `Wajib > ${formatRupiah(u.pin_free_max_amount)}` : 'Wajib 6 Digit'}
                    </span>
                  </div>
                  <Button size="sm" variant="primary" onClick={() => openEditUnit(u)}>
                    Ubah Aturan Unit
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 4: Mutasi & Transaksi */}
      {activeTab === 'transactions' && (
        <AppDataTable
          title="Riwayat Top Up & Belanja Koperasi"
          description="Log mutasi saldo siswa dari top up SIPDEI dan transaksi belanja QR/RFID di Koperasi Sekolah."
          icon={History}
          countLabel={`${transactions.length} Transaksi`}
          columns={txColumns}
          data={transactions}
          isLoading={loadingTx}
          clientPagination
          emptyTitle="Belum Ada Transaksi"
          emptyDescription="Belum ada transaksi dompet siswa."
        />
      )}

      {/* Modal Verifikasi Pengajuan Orang Tua */}
      <AppModal
        isOpen={Boolean(reviewingReq)}
        onClose={() => setReviewingReq(null)}
        showCloseButton={false}
        className="max-w-lg overflow-hidden rounded-3xl border-2 border-emerald-300 bg-white dark:border-emerald-700/80 dark:bg-[#1B2433] p-0 shadow-2xl shadow-emerald-950/20"
      >
        <div>
          <div className="h-1.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600" />
          <DialogHeader className="flex flex-row items-center justify-between bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 p-5 text-white">
            <div className="flex items-center gap-3.5">
              <div className="flex size-11 items-center justify-center rounded-2xl border border-white/30 bg-white/20 text-white shadow-sm backdrop-blur-md">
                <ShieldCheck className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-black text-white">Verifikasi Batas Belanja Siswa</DialogTitle>
                <DialogDescription className="text-xs text-emerald-100">
                  {reviewingReq?.student_name} ({reviewingReq?.class_name})
                </DialogDescription>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setReviewingReq(null)}
              className="flex size-9 items-center justify-center rounded-xl border border-white/25 bg-white/20 text-white shadow-xs transition-all hover:bg-rose-500 active:scale-95"
            >
              <X className="size-4" />
            </button>
          </DialogHeader>
          <DialogBody className="space-y-4 p-5 text-xs">
            <div className="rounded-2xl border-2 border-[#b6f6d9] bg-[#F2FBF7] p-4 dark:border-emerald-700/80 dark:bg-emerald-950/30">
              <div className="text-[11px] font-bold uppercase text-slate-500">Usulan Limit Harian dari Orang Tua</div>
              <div className="mt-1 text-xl font-black text-emerald-700 dark:text-emerald-400">
                {formatRupiah(reviewingReq?.requested_daily_limit)}
              </div>
              {reviewingReq?.reason && (
                <p className="mt-2 text-slate-600 dark:text-slate-300">Alasan: {reviewingReq.reason}</p>
              )}
            </div>
            <div>
              <label className="mb-1.5 block font-bold text-slate-700 dark:text-slate-200">Catatan Verifikasi (Opsional)</label>
              <IconTextarea
                rows={3}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Contoh: Disetujui sesuai kebutuhan sekolah."
                className="w-full rounded-xl border-2 border-[#b6f6d9] bg-white p-3.5 text-xs font-bold leading-relaxed text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </DialogBody>
          <DialogFooter className="flex items-center justify-end gap-2 border-t border-emerald-200/80 bg-slate-100/90 p-4 dark:border-emerald-800/60 dark:bg-slate-900/80">
            <Button
              type="button"
              className="h-9.5 rounded-xl border border-slate-300 bg-slate-200 px-4 font-black text-slate-700 hover:bg-slate-300"
              onClick={() => setReviewingReq(null)}
            >
              Tutup
            </Button>
            <Button
              type="button"
              disabled={reviewMutation.isPending}
              className="h-9.5 rounded-xl border-2 border-rose-600 bg-rose-600 px-4 font-black text-white shadow-md shadow-rose-600/20 hover:bg-rose-700 active:scale-95"
              onClick={() =>
                reviewMutation.mutate({ id: reviewingReq.id, decision: 'REJECTED', notes: reviewNotes })
              }
            >
              <XCircle className="mr-1.5 size-4" />
              Tolak
            </Button>
            <Button
              type="button"
              disabled={reviewMutation.isPending}
              className="h-9.5 rounded-xl border-2 border-emerald-600 bg-emerald-600 px-5 font-black text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 active:scale-95"
              onClick={() =>
                reviewMutation.mutate({ id: reviewingReq.id, decision: 'APPROVED', notes: reviewNotes })
              }
            >
              <CheckCircle2 className="mr-1.5 size-4" />
              Setujui
            </Button>
          </DialogFooter>
        </div>
      </AppModal>

      {/* Modal Edit Limit Siswa */}
      <AppModal
        isOpen={Boolean(editingStudent)}
        onClose={() => setEditingStudent(null)}
        showCloseButton={false}
        className="max-w-lg overflow-hidden rounded-3xl border-2 border-emerald-300 bg-white dark:border-emerald-700/80 dark:bg-[#1B2433] p-0 shadow-2xl shadow-emerald-950/20"
      >
        <div>
          <div className="h-1.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600" />
          <DialogHeader className="flex flex-row items-center justify-between bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 p-5 text-white">
            <div className="flex items-center gap-3.5">
              <div className="flex size-11 items-center justify-center rounded-2xl border border-white/30 bg-white/20 text-white shadow-sm backdrop-blur-md">
                <Users className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-black text-white">Atur Batas Belanja Siswa</DialogTitle>
                <DialogDescription className="text-xs text-emerald-100">
                  {editingStudent?.full_name} • {editingStudent?.class_name}
                </DialogDescription>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setEditingStudent(null)}
              className="flex size-9 items-center justify-center rounded-xl border border-white/25 bg-white/20 text-white shadow-xs transition-all hover:bg-rose-500 active:scale-95"
            >
              <X className="size-4" />
            </button>
          </DialogHeader>
          <DialogBody className="space-y-4 p-5 text-xs">
            <div>
              <label className="mb-1.5 block font-bold text-slate-700 dark:text-slate-200">
                Batas Harian Khusus (Rp) — kosongkan untuk ikut default unit
              </label>
              <IconInput
                type="number"
                value={studentDailyLimit}
                onChange={(e) => setStudentDailyLimit(e.target.value)}
                placeholder="Contoh: 20000"
                className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] bg-white px-3 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-bold text-slate-700 dark:text-slate-200">
                Batas Per Transaksi (Rp, Opsional)
              </label>
              <IconInput
                type="number"
                value={studentPerTxLimit}
                onChange={(e) => setStudentPerTxLimit(e.target.value)}
                placeholder="Kosongkan jika tidak dibatasi"
                className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] bg-white px-3 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <label className="flex items-center gap-2.5 rounded-xl border-2 border-[#b6f6d9] p-3 font-bold text-slate-700 dark:border-emerald-700/80 dark:text-slate-200">
              <input
                type="checkbox"
                checked={studentFrozen}
                onChange={(e) => setStudentFrozen(e.target.checked)}
                className="size-4 accent-emerald-600"
              />
              {studentFrozen ? <Lock className="size-4 text-rose-600" /> : <Unlock className="size-4 text-emerald-600" />}
              <span>Bekukan dompet belanja siswa ini sementara</span>
            </label>
            {studentFrozen && (
              <IconInput
                type="text"
                value={studentFrozenReason}
                onChange={(e) => setStudentFrozenReason(e.target.value)}
                placeholder="Alasan pembekuan (mis. kartu hilang)"
                className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] bg-white px-3 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100"
              />
            )}
            <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#b6f6d9] bg-[#F2FBF7] p-3 dark:border-emerald-700/80 dark:bg-slate-900/60">
              <div>
                <div className="font-bold text-slate-800 dark:text-slate-100">Keamanan PIN Belanja</div>
                <div className="text-[11px] text-slate-500">
                  Status:{' '}
                  {editingStudent?.pin_security?.is_pin_locked
                    ? 'Terkunci (Salah PIN)'
                    : editingStudent?.pin_security?.has_pin
                      ? 'PIN 6 Digit Aktif'
                      : 'Belum Diatur'}
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                disabled={resetPinMutation.isPending}
                className="rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold px-3 py-1.5 text-xs"
                onClick={() => resetPinMutation.mutate({ studentId: editingStudent.student_id })}
              >
                {resetPinMutation.isPending ? 'Mereset...' : 'Reset / Buka Kunci PIN'}
              </Button>
            </div>
          </DialogBody>
          <DialogFooter className="flex items-center justify-end gap-2 border-t border-emerald-200/80 bg-slate-100/90 p-4 dark:border-emerald-800/60 dark:bg-slate-900/80">
            <Button
              type="button"
              className="h-9.5 rounded-xl border border-slate-300 bg-slate-200 px-4 font-black text-slate-700 hover:bg-slate-300"
              onClick={() => setEditingStudent(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={studentLimitMutation.isPending}
              className="h-9.5 rounded-xl border-2 border-emerald-600 bg-emerald-600 px-5 font-black text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 active:scale-95"
              onClick={() =>
                studentLimitMutation.mutate({
                  studentId: editingStudent.student_id,
                  payload: {
                    daily_limit_override: studentDailyLimit === '' ? null : Number(studentDailyLimit),
                    per_tx_limit_override: studentPerTxLimit === '' ? null : Number(studentPerTxLimit),
                    is_frozen: studentFrozen,
                    frozen_reason: studentFrozen ? studentFrozenReason : null,
                  },
                })
              }
            >
              Simpan Perubahan
            </Button>
          </DialogFooter>
        </div>
      </AppModal>

      {/* Modal Edit Aturan Unit */}
      <AppModal
        isOpen={Boolean(editingUnit)}
        onClose={() => setEditingUnit(null)}
        showCloseButton={false}
        className="max-w-lg overflow-hidden rounded-3xl border-2 border-emerald-300 bg-white dark:border-emerald-700/80 dark:bg-[#1B2433] p-0 shadow-2xl shadow-emerald-950/20"
      >
        <div>
          <div className="h-1.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600" />
          <DialogHeader className="flex flex-row items-center justify-between bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 p-5 text-white">
            <div className="flex items-center gap-3.5">
              <div className="flex size-11 items-center justify-center rounded-2xl border border-white/30 bg-white/20 text-white shadow-sm backdrop-blur-md">
                <Settings2 className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-black text-white">Aturan Dompet Unit Pendidikan</DialogTitle>
                <DialogDescription className="text-xs text-emerald-100">{editingUnit?.unit_name}</DialogDescription>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setEditingUnit(null)}
              className="flex size-9 items-center justify-center rounded-xl border border-white/25 bg-white/20 text-white shadow-xs transition-all hover:bg-rose-500 active:scale-95"
            >
              <X className="size-4" />
            </button>
          </DialogHeader>
          <DialogBody className="space-y-4 p-5 text-xs">
            <label className="flex items-center gap-2.5 rounded-xl border-2 border-[#b6f6d9] p-3 font-bold text-slate-700 dark:border-emerald-700/80 dark:text-slate-200">
              <input
                type="checkbox"
                checked={unitForm.is_wallet_active}
                onChange={(e) => setUnitForm((s) => ({ ...s, is_wallet_active: e.target.checked }))}
                className="size-4 accent-emerald-600"
              />
              <span>Aktifkan fitur belanja koperasi untuk unit ini</span>
            </label>
            <div>
              <label className="mb-1.5 block font-bold text-slate-700 dark:text-slate-200">Default Batas Belanja Harian (Rp)</label>
              <IconInput
                type="number"
                value={unitForm.default_daily_limit}
                onChange={(e) => setUnitForm((s) => ({ ...s, default_daily_limit: Number(e.target.value) }))}
                className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] bg-white px-3 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-bold text-slate-700 dark:text-slate-200">Default Batas Per Transaksi (Rp, Opsional)</label>
              <IconInput
                type="number"
                value={unitForm.default_per_tx_limit}
                onChange={(e) => setUnitForm((s) => ({ ...s, default_per_tx_limit: e.target.value }))}
                placeholder="Kosongkan jika tidak dibatasi"
                className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] bg-white px-3 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <label className="flex items-center gap-2.5 rounded-xl border-2 border-[#b6f6d9] p-3 font-bold text-slate-700 dark:border-emerald-700/80 dark:text-slate-200">
              <input
                type="checkbox"
                checked={unitForm.allow_parent_limit_request}
                onChange={(e) => setUnitForm((s) => ({ ...s, allow_parent_limit_request: e.target.checked }))}
                className="size-4 accent-emerald-600"
              />
              <span>Izinkan orang tua mengajukan batas maksimal (verifikasi sekolah)</span>
            </label>
            <label className="flex items-center gap-2.5 rounded-xl border-2 border-[#b6f6d9] p-3 font-bold text-slate-700 dark:border-emerald-700/80 dark:text-slate-200">
              <input
                type="checkbox"
                checked={Boolean(unitForm.require_pin)}
                onChange={(e) => setUnitForm((s) => ({ ...s, require_pin: e.target.checked }))}
                className="size-4 accent-emerald-600"
              />
              <span>Wajibkan PIN 6 digit siswa saat transaksi belanja koperasi</span>
            </label>
            {unitForm.require_pin && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-bold text-slate-700 dark:text-slate-200">Bebas PIN s/d (Rp)</label>
                  <IconInput
                    type="number"
                    min={0}
                    value={unitForm.pin_free_max_amount ?? 0}
                    onChange={(e) => setUnitForm((s) => ({ ...s, pin_free_max_amount: Number(e.target.value) }))}
                    placeholder="0 = semua wajib"
                    className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] bg-white px-3 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700 dark:text-slate-200">Maks. Salah PIN</label>
                  <IconInput
                    type="number"
                    min={3}
                    max={10}
                    value={unitForm.max_pin_attempts ?? 5}
                    onChange={(e) => setUnitForm((s) => ({ ...s, max_pin_attempts: Number(e.target.value) }))}
                    className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] bg-white px-3 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700 dark:text-slate-200">Kunci (Menit)</label>
                  <IconInput
                    type="number"
                    min={5}
                    max={1440}
                    value={unitForm.pin_lock_minutes ?? 15}
                    onChange={(e) => setUnitForm((s) => ({ ...s, pin_lock_minutes: Number(e.target.value) }))}
                    className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] bg-white px-3 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            )}
          </DialogBody>
          <DialogFooter className="flex items-center justify-end gap-2 border-t border-emerald-200/80 bg-slate-100/90 p-4 dark:border-emerald-800/60 dark:bg-slate-900/80">
            <Button
              type="button"
              className="h-9.5 rounded-xl border border-slate-300 bg-slate-200 px-4 font-black text-slate-700 hover:bg-slate-300"
              onClick={() => setEditingUnit(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={unitSettingMutation.isPending}
              className="h-9.5 rounded-xl border-2 border-emerald-600 bg-emerald-600 px-5 font-black text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 active:scale-95"
              onClick={() =>
                unitSettingMutation.mutate({
                  unitId: editingUnit.unit_id,
                  payload: {
                    ...unitForm,
                    default_per_tx_limit:
                      unitForm.default_per_tx_limit === '' ? null : Number(unitForm.default_per_tx_limit),
                  },
                })
              }
            >
              Simpan Aturan Unit
            </Button>
          </DialogFooter>
        </div>
      </AppModal>
    </PageContainer>
  );
}
