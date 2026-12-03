import { api } from './api'

/**
 * Service API untuk Manajemen Master Data Semester (Ganjil / Genap).
 */
export const semesterService = {
  getDaftar: async (params = {}) => {
    const { data } = await api.get('/master/semester', { params })
    return data
  },

  getDropdown: async (params = {}) => {
    const { data } = await api.get('/master/semester/dropdown', { params })
    return data?.data || []
  },

  getStats: async (params = {}) => {
    const { data } = await api.get('/master/semester/stats', { params })
    return data?.data || {}
  },

  getDetail: async (id) => {
    const { data } = await api.get(`/master/semester/${id}`)
    return data?.data || {}
  },

  tambah: async (payload) => {
    const { data } = await api.post('/master/semester', payload)
    return data
  },

  ubah: async ({ id, payload }) => {
    const { data } = await api.put(`/master/semester/${id}`, payload)
    return data
  },

  setAktif: async (id) => {
    const { data } = await api.post(`/master/semester/${id}/set-aktif`)
    return data
  },

  hapus: async (id) => {
    const { data } = await api.delete(`/master/semester/${id}`)
    return data
  },

  pulihkan: async (id) => {
    const { data } = await api.post(`/master/semester/${id}/restore`)
    return data
  },
}

