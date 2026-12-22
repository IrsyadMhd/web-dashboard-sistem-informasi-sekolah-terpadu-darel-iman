import { api } from './api'

export const scheduleService = {
  getDaftar: async (params = {}) => {
    const { data } = await api.get('/schedules', { params })
    return data
  },
  getOptions: async () => {
    const { data } = await api.get('/schedules-options')
    return data?.data || {}
  },
  getDetail: async (id) => {
    const { data } = await api.get(`/schedules/${id}`)
    return data?.data || {}
  },
  tambah: async (payload) => {
    const { data } = await api.post('/schedules', payload)
    return data
  },
  ubah: async ({ id, payload }) => {
    const { data } = await api.put(`/schedules/${id}`, payload)
    return data
  },
  hapus: async (id) => {
    const { data } = await api.delete(`/schedules/${id}`)
    return data
  },
  checkConflict: async (payload) => {
    const { data } = await api.post('/schedules/check-conflict', payload)
    return data
  },
  getAvailability: async (params = {}) => {
    const { data } = await api.get('/schedules/availability', { params })
    return data?.data || {}
  },
  getMatrix: async (params = {}) => {
    const { data } = await api.get('/schedules/matrix', { params })
    return data?.data || {}
  },
  prosesImport: async (payloadOrFormData) => {
    const isFormData = typeof FormData !== 'undefined' && payloadOrFormData instanceof FormData
    const { data } = await api.post('/schedules/import', payloadOrFormData, isFormData
      ? { headers: { 'Content-Type': 'multipart/form-data' } }
      : undefined)
    return data
  },
}

