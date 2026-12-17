package com.nissi.sales.dto.report;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class ReportDtos {

    private ReportDtos() {}

    public record SalesTrendPoint(
            String periodLabel,
            long invoiceCount,
            BigDecimal invoicedSales,
            BigDecimal paymentsReceived
    ) {}

    public record CustomerReportRow(
            Long customerId,
            String customerName,
            String mobile,
            String siteName,
            long quotationCount,
            long invoiceCount,
            BigDecimal totalSales,
            BigDecimal totalReceived,
            BigDecimal outstandingAmount
    ) {}

    public record BusinessReportResponse(
            String period,
            LocalDate fromDate,
            LocalDate toDate,
            long totalQuotations,
            long acceptedQuotations,
            long rejectedQuotations,
            long pendingQuotations,
            long totalInvoices,
            long fullyPaidInvoices,
            BigDecimal totalSales,
            BigDecimal totalPaymentsReceived,
            BigDecimal advancePayments,
            BigDecimal pendingPayments,
            long totalFeedbackCount,
            double averageRating,
            List<SalesTrendPoint> salesTrend,
            List<CustomerReportRow> customerReports
    ) {}
}
