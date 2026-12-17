package com.nissi.sales.dto.dashboard;

import com.nissi.sales.dto.quotation.QuotationDtos.QuotationSummaryResponse;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record ShopDashboardResponse(
        String shopName,
        LocalDate fromDate,
        LocalDate toDate,
        long totalCustomers,
        long totalQuotations,
        long acceptedQuotations,
        long rejectedQuotations,
        long pendingQuotations,
        long totalInvoices,
        BigDecimal totalSales,
        BigDecimal totalAmountReceived,
        BigDecimal totalAdvancePayments,
        BigDecimal totalPendingPayments,
        long fullyPaidInvoices,
        List<QuotationSummaryResponse> recentQuotations
) {}
