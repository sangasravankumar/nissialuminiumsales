import api from './axiosClient';

export const authApi = {
  loginAdmin: (payload) => api.post('/auth/admin/login', payload).then((r) => r.data.data),
  loginShop: (payload) => api.post('/auth/shop/login', payload).then((r) => r.data.data),
  changeShopPassword: (payload) => api.post('/auth/shop/change-password', payload).then((r) => r.data.data),
  forgotShopPassword: (payload) => api.post('/auth/shop/forgot-password', payload).then((r) => r.data.message),
  me: () => api.get('/auth/me').then((r) => r.data.data),
};

export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard').then((r) => r.data.data),
  listShops: () => api.get('/admin/shops').then((r) => r.data.data),
  createShop: (payload) => api.post('/admin/shops', payload).then((r) => r.data.data),
  updateShopStatus: (shopId, active) => api.patch(`/admin/shops/${shopId}/status`, { active }).then((r) => r.data.data),
  resetOwnerPassword: (shopId, temporaryPassword) =>
    api.post(`/admin/shops/${shopId}/reset-password`, { temporaryPassword }).then((r) => r.data.data),
  listAuditLogs: (params = {}) => api.get('/admin/audit-logs', { params }).then((r) => r.data.data),
};

export const shopApi = {
  getDashboard: (params) => api.get('/shop/dashboard', { params }).then((r) => r.data.data),
  searchCustomers: (q = '') => api.get('/shop/customers', { params: { q } }).then((r) => r.data.data),
  searchCustomersPaged: (params) => api.get('/shop/customers/paged', { params }).then((r) => r.data.data),
  createCustomer: (payload) => api.post('/shop/customers', payload).then((r) => r.data.data),
  updateCustomer: (id, payload) => api.put(`/shop/customers/${id}`, payload).then((r) => r.data.data),
  getCustomerHistory: (id) => api.get(`/shop/customers/${id}/history`).then((r) => r.data.data),
  listQuotations: (params) => api.get('/shop/quotations', { params }).then((r) => r.data.data),
  listQuotationsPaged: (params) => api.get('/shop/quotations/paged', { params }).then((r) => r.data.data),
  getQuotation: (id) => api.get(`/shop/quotations/${id}`).then((r) => r.data.data),
  createQuotation: (payload) => api.post('/shop/quotations', payload).then((r) => r.data.data),
  updateQuotation: (id, payload) => api.put(`/shop/quotations/${id}`, payload).then((r) => r.data.data),
  fetchQuotationPdfBlob: (id, download = false) =>
    api.get(`/shop/quotations/${id}/pdf`, { params: { download }, responseType: 'blob' }).then((r) => r.data),
  shareWhatsApp: (id) => api.post(`/shop/quotations/${id}/whatsapp-share`).then((r) => r.data.data),
  updateQuotationStatus: (id, payload) => api.patch(`/shop/quotations/${id}/status`, payload).then((r) => r.data.data),

  listInvoices: (params) => api.get('/shop/invoices', { params }).then((r) => r.data.data),
  listInvoicesPaged: (params) => api.get('/shop/invoices/paged', { params }).then((r) => r.data.data),
  getInvoice: (id) => api.get(`/shop/invoices/${id}`).then((r) => r.data.data),
  createInvoiceFromQuotation: (quotationId, payload = {}) =>
    api.post(`/shop/invoices/from-quotation/${quotationId}`, payload).then((r) => r.data.data),
  fetchInvoicePdfBlob: (id, download = false) =>
    api.get(`/shop/invoices/${id}/pdf`, { params: { download }, responseType: 'blob' }).then((r) => r.data),
  shareInvoiceWhatsApp: (id) => api.post(`/shop/invoices/${id}/whatsapp-share`).then((r) => r.data.data),
  completeInvoiceWork: (id) => api.post(`/shop/invoices/${id}/complete-work`).then((r) => r.data.data),
  sendInvoiceFeedbackLink: (id) => api.post(`/shop/invoices/${id}/send-feedback-link`).then((r) => r.data.data),

  listPayments: (params) => api.get('/shop/payments', { params }).then((r) => r.data.data),
  listPaymentsPaged: (params) => api.get('/shop/payments/paged', { params }).then((r) => r.data.data),
  listInvoicePayments: (invoiceId) => api.get(`/shop/payments/invoice/${invoiceId}`).then((r) => r.data.data),
  getOutstandingPayments: () => api.get('/shop/payments/outstanding').then((r) => r.data.data),
  recordPayment: (payload) => api.post('/shop/payments', payload).then((r) => r.data.data),
  fetchPaymentReceiptPdfBlob: (paymentId, download = false) =>
    api.get(`/shop/payments/${paymentId}/receipt-pdf`, { params: { download }, responseType: 'blob' }).then((r) => r.data),
  sharePaymentWhatsApp: (paymentId) => api.post(`/shop/payments/${paymentId}/whatsapp-share`).then((r) => r.data.data),

  getWhatsAppStatus: () => api.get('/shop/whatsapp/status').then((r) => r.data.data),
  listWhatsAppMessages: (referenceType = '') =>
    api.get('/shop/whatsapp/messages', { params: referenceType ? { referenceType } : {} }).then((r) => r.data.data),

  listFeedbacks: () => api.get('/shop/feedback').then((r) => r.data.data),
  allowFeedbackResubmit: (id) => api.post(`/shop/feedback/${id}/allow-resubmit`).then((r) => r.data.data),

  getBusinessReport: (params) => api.get('/shop/reports/summary', { params }).then((r) => r.data.data),
  exportReportCsvBlob: (params) =>
    api.get('/shop/reports/export/csv', { params, responseType: 'blob' }).then((r) => r.data),
  exportReportExcelBlob: (params) =>
    api.get('/shop/reports/export/excel', { params, responseType: 'blob' }).then((r) => r.data),

  getSettings: () => api.get('/shop/settings').then((r) => r.data.data),
  updateSettings: (payload) => api.put('/shop/settings', payload).then((r) => r.data.data),
  listAuditLogs: (action = '') =>
    api.get('/shop/audit-logs', { params: action ? { action } : {} }).then((r) => r.data.data),
  globalSearch: (q) => api.get('/shop/search', { params: { q } }).then((r) => r.data.data),
  exportBackupBlob: () => api.get('/shop/backup/export', { responseType: 'blob' }).then((r) => r.data),
};

export const publicApi = {
  getQuotation: (token) => api.get(`/public/quotations/${token}`).then((r) => r.data.data),
  respondQuotation: (token, payload) => api.post(`/public/quotations/${token}/respond`, payload).then((r) => r.data.data),
  getQuotationPdfUrl: (token) => `${import.meta.env.VITE_API_BASE_URL || '/api/v1'}/public/quotations/${token}/pdf`,
  getFeedback: (token) => api.get(`/public/feedback/${token}`).then((r) => r.data.data),
  submitFeedback: (token, payload) => api.post(`/public/feedback/${token}`, payload).then((r) => r.data.data),
};
