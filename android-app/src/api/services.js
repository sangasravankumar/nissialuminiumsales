import api, { cachedGet, clearApiCache } from './axiosClient';

export const authApi = {
  loginShop: (payload) =>
    api.post('/auth/shop/login', payload).then((r) => {
      clearApiCache();
      return r.data.data;
    }),
  changeShopPassword: (payload) =>
    api.post('/auth/shop/change-password', payload).then((r) => r.data.data),
  forgotShopPassword: (payload) =>
    api.post('/auth/shop/forgot-password', payload).then((r) => r.data.message),
  me: () => api.get('/auth/me').then((r) => r.data.data),
};

export const shopApi = {
  getDashboard: (params) => cachedGet('/shop/dashboard', params, { ttlMs: 15000 }),
  searchCustomers: (q = '') => cachedGet('/shop/customers', { q }, { ttlMs: 15000 }),
  searchCustomersPaged: (params) => cachedGet('/shop/customers/paged', params, { ttlMs: 15000 }),
  createCustomer: (payload) => api.post('/shop/customers', payload).then((r) => r.data.data),
  updateCustomer: (id, payload) => api.put(`/shop/customers/${id}`, payload).then((r) => r.data.data),
  getCustomerHistory: (id) => cachedGet(`/shop/customers/${id}/history`, {}, { ttlMs: 15000 }),

  listQuotations: (params) => cachedGet('/shop/quotations', params, { ttlMs: 15000 }),
  listQuotationsPaged: (params) => cachedGet('/shop/quotations/paged', params, { ttlMs: 15000 }),
  getQuotation: (id) => cachedGet(`/shop/quotations/${id}`, {}, { ttlMs: 15000 }),
  createQuotation: (payload) => api.post('/shop/quotations', payload).then((r) => r.data.data),
  updateQuotation: (id, payload) => api.put(`/shop/quotations/${id}`, payload).then((r) => r.data.data),
  fetchQuotationPdfBlob: (id, download = false) =>
    api.get(`/shop/quotations/${id}/pdf`, { params: { download }, responseType: 'blob' }).then((r) => r.data),
  shareWhatsApp: (id) => api.post(`/shop/quotations/${id}/whatsapp-share`).then((r) => r.data.data),
  updateQuotationStatus: (id, payload) => api.patch(`/shop/quotations/${id}/status`, payload).then((r) => r.data.data),

  listInvoices: (params) => cachedGet('/shop/invoices', params, { ttlMs: 15000 }),
  listInvoicesPaged: (params) => cachedGet('/shop/invoices/paged', params, { ttlMs: 15000 }),
  getInvoice: (id) => cachedGet(`/shop/invoices/${id}`, {}, { ttlMs: 15000 }),
  createInvoiceFromQuotation: (quotationId, payload = {}) =>
    api.post(`/shop/invoices/from-quotation/${quotationId}`, payload).then((r) => r.data.data),
  fetchInvoicePdfBlob: (id, download = false) =>
    api.get(`/shop/invoices/${id}/pdf`, { params: { download }, responseType: 'blob' }).then((r) => r.data),
  shareInvoiceWhatsApp: (id) => api.post(`/shop/invoices/${id}/whatsapp-share`).then((r) => r.data.data),
  completeInvoiceWork: (id) => api.post(`/shop/invoices/${id}/complete-work`).then((r) => r.data.data),
  sendInvoiceFeedbackLink: (id) => api.post(`/shop/invoices/${id}/send-feedback-link`).then((r) => r.data.data),

  listPayments: (params) => cachedGet('/shop/payments', params, { ttlMs: 15000 }),
  listPaymentsPaged: (params) => cachedGet('/shop/payments/paged', params, { ttlMs: 15000 }),
  listInvoicePayments: (invoiceId) => cachedGet(`/shop/payments/invoice/${invoiceId}`, {}, { ttlMs: 15000 }),
  getOutstandingPayments: () => cachedGet('/shop/payments/outstanding', {}, { ttlMs: 15000 }),
  recordPayment: (payload) => api.post('/shop/payments', payload).then((r) => r.data.data),
  fetchPaymentReceiptPdfBlob: (paymentId, download = false) =>
    api.get(`/shop/payments/${paymentId}/receipt-pdf`, { params: { download }, responseType: 'blob' }).then((r) => r.data),
  sharePaymentWhatsApp: (paymentId) => api.post(`/shop/payments/${paymentId}/whatsapp-share`).then((r) => r.data.data),

  getWhatsAppStatus: () => cachedGet('/shop/whatsapp/status', {}, { ttlMs: 30000 }),
  listWhatsAppMessages: (referenceType = '') =>
    cachedGet('/shop/whatsapp/messages', referenceType ? { referenceType } : {}, { ttlMs: 15000 }),

  listFeedbacks: () => cachedGet('/shop/feedback', {}, { ttlMs: 20000 }),
  allowFeedbackResubmit: (id) => api.post(`/shop/feedback/${id}/allow-resubmit`).then((r) => r.data.data),

  getBusinessReport: (params) => cachedGet('/shop/reports/summary', params, { ttlMs: 20000 }),
  exportReportCsvBlob: (params) =>
    api.get('/shop/reports/export/csv', { params, responseType: 'blob' }).then((r) => r.data),
  exportReportExcelBlob: (params) =>
    api.get('/shop/reports/export/excel', { params, responseType: 'blob' }).then((r) => r.data),

  getSettings: () => cachedGet('/shop/settings', {}, { ttlMs: 30000 }),
  updateSettings: (payload) => api.put('/shop/settings', payload).then((r) => r.data.data),
  listAuditLogs: (action = '') =>
    cachedGet('/shop/audit-logs', action ? { action } : {}, { ttlMs: 15000 }),
  globalSearch: (q) => api.get('/shop/search', { params: { q } }).then((r) => r.data.data),
  exportBackupBlob: () => api.get('/shop/backup/export', { responseType: 'blob' }).then((r) => r.data),
};
