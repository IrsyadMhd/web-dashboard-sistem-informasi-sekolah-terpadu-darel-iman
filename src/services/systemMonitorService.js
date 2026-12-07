import api from './api'

export const systemMonitorService = {
  getOverview: async () => {
    const res = await api.get('/v1/system-monitor/overview', { noDedupe: true })
    return res.data
  },

  getLogs: async (params = {}) => {
    const res = await api.get('/v1/system-monitor/logs', { params, noDedupe: true })
    return res.data
  },

  getAuditTrail: async (params = {}) => {
    const res = await api.get('/v1/system-monitor/audit-trail', { params })
    return res.data
  },

  clearCache: async () => {
    const res = await api.post('/v1/system-monitor/actions/clear-cache')
    return res.data
  },

  retryFailedJobs: async (jobId = 'all') => {
    const res = await api.post('/v1/system-monitor/actions/retry-failed-jobs', { job_id: jobId })
    return res.data
  },
}

export default systemMonitorService

