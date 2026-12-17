package com.nissi.sales.service;

import com.nissi.sales.common.enums.PaymentStatus;
import com.nissi.sales.common.enums.PaymentType;
import com.nissi.sales.common.enums.QuotationStatus;
import com.nissi.sales.dto.report.ReportDtos.*;
import com.nissi.sales.entity.*;
import com.nissi.sales.repository.*;
import com.nissi.sales.security.SecurityUtils;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.WeekFields;
import java.util.*;

@Service
public class ReportService {

    private final CustomerRepository customerRepository;
    private final QuotationRepository quotationRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final CustomerFeedbackRepository feedbackRepository;

    public ReportService(CustomerRepository customerRepository,
                         QuotationRepository quotationRepository,
                         InvoiceRepository invoiceRepository,
                         PaymentRepository paymentRepository,
                         CustomerFeedbackRepository feedbackRepository) {
        this.customerRepository = customerRepository;
        this.quotationRepository = quotationRepository;
        this.invoiceRepository = invoiceRepository;
        this.paymentRepository = paymentRepository;
        this.feedbackRepository = feedbackRepository;
    }

    @Transactional(readOnly = true)
    public BusinessReportResponse getBusinessReport(String period, LocalDate customFrom, LocalDate customTo) {
        Long shopId = SecurityUtils.requireShopId();
        LocalDate today = LocalDate.now();

        String normalizedPeriod = period == null ? "MONTHLY" : period.trim().toUpperCase();
        LocalDate fromDate = null;
        LocalDate toDate = today;

        switch (normalizedPeriod) {
            case "DAILY" -> fromDate = today.minusDays(13);
            case "WEEKLY" -> fromDate = today.minusWeeks(7).with(DayOfWeek.MONDAY);
            case "MONTHLY" -> fromDate = today.withDayOfMonth(1).minusMonths(5);
            case "YEARLY" -> fromDate = LocalDate.of(today.getYear() - 2, 1, 1);
            case "CUSTOM" -> {
                fromDate = customFrom;
                toDate = customTo != null ? customTo : today;
            }
            case "ALL" -> {
                fromDate = null;
                toDate = null;
            }
            default -> {
                normalizedPeriod = "MONTHLY";
                fromDate = today.withDayOfMonth(1).minusMonths(5);
            }
        }

        List<Quotation> quotations = quotationRepository.searchByShop(shopId, null, fromDate, toDate, null);
        List<Invoice> invoices = invoiceRepository.searchByShop(shopId, null, fromDate, toDate, null);
        List<Payment> payments = paymentRepository.searchByShop(shopId, null, null, fromDate, toDate, null);
        List<CustomerFeedback> feedbacks = feedbackRepository.findByShopIdWithDetails(shopId);

        long acceptedQuotes = quotations.stream().filter(q -> q.getStatus() == QuotationStatus.ACCEPTED).count();
        long rejectedQuotes = quotations.stream().filter(q -> q.getStatus() == QuotationStatus.REJECTED).count();
        long pendingQuotes = quotations.stream()
                .filter(q -> q.getStatus() == QuotationStatus.DRAFT || q.getStatus() == QuotationStatus.SENT)
                .count();

        long fullyPaidInvoices = invoices.stream().filter(i -> i.getPaymentStatus() == PaymentStatus.FULLY_PAID).count();
        BigDecimal totalSales = invoices.stream().map(Invoice::getGrandTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalPaymentsReceived = payments.stream().map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal advancePayments = payments.stream()
                .filter(p -> p.getPaymentType() == PaymentType.ADVANCE)
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal pendingPayments = invoices.stream().map(Invoice::getRemainingBalance).reduce(BigDecimal.ZERO, BigDecimal::add);

        double avgRating = Math.round(
                feedbacks.stream().mapToInt(CustomerFeedback::getOverallRating).average().orElse(0) * 10.0
        ) / 10.0;

        List<SalesTrendPoint> trend = buildTrend(normalizedPeriod, invoices, payments);
        List<CustomerReportRow> customerRows = buildCustomerRows(shopId, quotations, invoices);

        return new BusinessReportResponse(
                normalizedPeriod,
                fromDate,
                toDate,
                quotations.size(),
                acceptedQuotes,
                rejectedQuotes,
                pendingQuotes,
                invoices.size(),
                fullyPaidInvoices,
                totalSales,
                totalPaymentsReceived,
                advancePayments,
                pendingPayments,
                feedbacks.size(),
                avgRating,
                trend,
                customerRows
        );
    }

    @Transactional(readOnly = true)
    public byte[] exportCsv(String period, LocalDate fromDate, LocalDate toDate) {
        BusinessReportResponse report = getBusinessReport(period, fromDate, toDate);
        StringBuilder sb = new StringBuilder();
        sb.append("Customer Name,Mobile,Site Name,Quotations,Invoices,Total Sales (INR),Amount Received (INR),Outstanding (INR)\n");
        for (CustomerReportRow row : report.customerReports()) {
            sb.append(csv(row.customerName())).append(',')
                    .append(csv(row.mobile())).append(',')
                    .append(csv(row.siteName())).append(',')
                    .append(row.quotationCount()).append(',')
                    .append(row.invoiceCount()).append(',')
                    .append(row.totalSales()).append(',')
                    .append(row.totalReceived()).append(',')
                    .append(row.outstandingAmount()).append('\n');
        }
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    @Transactional(readOnly = true)
    public byte[] exportExcel(String period, LocalDate fromDate, LocalDate toDate) {
        Long shopId = SecurityUtils.requireShopId();
        BusinessReportResponse report = getBusinessReport(period, fromDate, toDate);
        List<Invoice> invoices = invoiceRepository.searchByShop(shopId, null, report.fromDate(), report.toDate(), null);
        List<Payment> payments = paymentRepository.searchByShop(shopId, null, null, report.fromDate(), report.toDate(), null);

        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            CellStyle headerStyle = wb.createCellStyle();
            Font headerFont = wb.createFont();
            headerFont.setBold(true);
            headerStyle.setFont(headerFont);

            // Sheet 1: Summary
            Sheet summary = wb.createSheet("Summary");
            addRow(summary, 0, headerStyle, "Metric", "Value");
            addRow(summary, 1, null, "Period", report.period());
            addRow(summary, 2, null, "Total Quotations", String.valueOf(report.totalQuotations()));
            addRow(summary, 3, null, "Accepted Quotations", String.valueOf(report.acceptedQuotations()));
            addRow(summary, 4, null, "Rejected Quotations", String.valueOf(report.rejectedQuotations()));
            addRow(summary, 5, null, "Total Invoices", String.valueOf(report.totalInvoices()));
            addRow(summary, 6, null, "Fully Paid Invoices", String.valueOf(report.fullyPaidInvoices()));
            addRow(summary, 7, null, "Total Sales (INR)", report.totalSales().toPlainString());
            addRow(summary, 8, null, "Payments Received (INR)", report.totalPaymentsReceived().toPlainString());
            addRow(summary, 9, null, "Advance Payments (INR)", report.advancePayments().toPlainString());
            addRow(summary, 10, null, "Pending Receivables (INR)", report.pendingPayments().toPlainString());
            addRow(summary, 11, null, "Average Rating", String.valueOf(report.averageRating()));

            // Sheet 2: Sales Trend
            Sheet trendSheet = wb.createSheet("Sales Trend");
            addRow(trendSheet, 0, headerStyle, "Period", "Invoices", "Invoiced Sales (INR)", "Payments Received (INR)");
            int rowIdx = 1;
            for (SalesTrendPoint pt : report.salesTrend()) {
                addRow(trendSheet, rowIdx++, null,
                        pt.periodLabel(),
                        String.valueOf(pt.invoiceCount()),
                        pt.invoicedSales().toPlainString(),
                        pt.paymentsReceived().toPlainString());
            }

            // Sheet 3: Customer-Wise Sales
            Sheet custSheet = wb.createSheet("Customer Sales");
            addRow(custSheet, 0, headerStyle, "Customer", "Mobile", "Site", "Quotations", "Invoices", "Total Sales", "Received", "Outstanding");
            rowIdx = 1;
            for (CustomerReportRow c : report.customerReports()) {
                addRow(custSheet, rowIdx++, null,
                        c.customerName(), c.mobile(), safe(c.siteName()),
                        String.valueOf(c.quotationCount()), String.valueOf(c.invoiceCount()),
                        c.totalSales().toPlainString(), c.totalReceived().toPlainString(), c.outstandingAmount().toPlainString());
            }

            // Sheet 4: Invoices
            Sheet invSheet = wb.createSheet("Invoices");
            addRow(invSheet, 0, headerStyle, "Invoice #", "Date", "Quotation #", "Customer", "Total", "Received", "Remaining", "Status");
            rowIdx = 1;
            for (Invoice inv : invoices) {
                addRow(invSheet, rowIdx++, null,
                        inv.getInvoiceNumber(), inv.getInvoiceDate().toString(), inv.getQuotation().getQuotationNumber(),
                        inv.getCustomer().getName(), inv.getGrandTotal().toPlainString(),
                        inv.getAmountReceived().toPlainString(), inv.getRemainingBalance().toPlainString(),
                        inv.getPaymentStatus().name());
            }

            // Sheet 5: Payments
            Sheet paySheet = wb.createSheet("Payments");
            addRow(paySheet, 0, headerStyle, "Payment #", "Date", "Invoice #", "Customer", "Type", "Mode", "Reference #", "Amount");
            rowIdx = 1;
            for (Payment p : payments) {
                addRow(paySheet, rowIdx++, null,
                        p.getPaymentNumber(), p.getPaymentDate().toString(), p.getInvoice().getInvoiceNumber(),
                        p.getCustomer().getName(), p.getPaymentType().name(), p.getPaymentMode().name(),
                        safe(p.getReferenceNumber()), p.getAmount().toPlainString());
            }

            wb.write(baos);
            return baos.toByteArray();
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to build Excel report: " + ex.getMessage(), ex);
        }
    }

    private void addRow(Sheet sheet, int rowIdx, CellStyle style, String... values) {
        Row row = sheet.createRow(rowIdx);
        for (int i = 0; i < values.length; i++) {
            Cell cell = row.createCell(i);
            cell.setCellValue(values[i] != null ? values[i] : "");
            if (style != null) {
                cell.setCellStyle(style);
            }
        }
    }

    private String safe(String s) {
        return s != null ? s : "";
    }

    private List<SalesTrendPoint> buildTrend(String period, List<Invoice> invoices, List<Payment> payments) {
        Map<String, TrendAccumulator> map = new TreeMap<>();

        for (Invoice inv : invoices) {
            String bucket = bucketKey(period, inv.getInvoiceDate());
            TrendAccumulator acc = map.computeIfAbsent(bucket, k -> new TrendAccumulator());
            acc.invoiceCount++;
            acc.sales = acc.sales.add(inv.getGrandTotal());
        }

        for (Payment p : payments) {
            String bucket = bucketKey(period, p.getPaymentDate());
            TrendAccumulator acc = map.computeIfAbsent(bucket, k -> new TrendAccumulator());
            acc.received = acc.received.add(p.getAmount());
        }

        return map.entrySet().stream()
                .map(e -> new SalesTrendPoint(e.getKey(), e.getValue().invoiceCount, e.getValue().sales, e.getValue().received))
                .toList();
    }

    private String bucketKey(String period, LocalDate date) {
        return switch (period) {
            case "DAILY" -> date.format(DateTimeFormatter.ISO_LOCAL_DATE);
            case "WEEKLY" -> {
                int week = date.get(WeekFields.ISO.weekOfWeekBasedYear());
                int year = date.get(WeekFields.ISO.weekBasedYear());
                yield String.format("%d-W%02d", year, week);
            }
            case "YEARLY" -> String.valueOf(date.getYear());
            default -> String.format("%d-%02d", date.getYear(), date.getMonthValue());
        };
    }

    private List<CustomerReportRow> buildCustomerRows(Long shopId, List<Quotation> quotations, List<Invoice> invoices) {
        List<Customer> customers = customerRepository.findByShopIdOrderByCreatedAtDesc(shopId);
        Map<Long, Long> quoteCounts = new HashMap<>();
        for (Quotation q : quotations) {
            quoteCounts.merge(q.getCustomer().getId(), 1L, Long::sum);
        }

        Map<Long, List<Invoice>> invByCustomer = new HashMap<>();
        for (Invoice i : invoices) {
            invByCustomer.computeIfAbsent(i.getCustomer().getId(), k -> new ArrayList<>()).add(i);
        }

        List<CustomerReportRow> rows = new ArrayList<>();
        for (Customer c : customers) {
            List<Invoice> custInvs = invByCustomer.getOrDefault(c.getId(), List.of());
            long qCount = quoteCounts.getOrDefault(c.getId(), 0L);
            if (qCount == 0 && custInvs.isEmpty()) {
                continue;
            }
            BigDecimal sales = custInvs.stream().map(Invoice::getGrandTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal received = custInvs.stream().map(Invoice::getAmountReceived).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal outstanding = custInvs.stream().map(Invoice::getRemainingBalance).reduce(BigDecimal.ZERO, BigDecimal::add);

            rows.add(new CustomerReportRow(
                    c.getId(),
                    c.getName(),
                    c.getMobile(),
                    c.getSiteName(),
                    qCount,
                    custInvs.size(),
                    sales,
                    received,
                    outstanding
            ));
        }

        rows.sort(Comparator.comparing(CustomerReportRow::totalSales).reversed());
        return rows;
    }

    private String csv(String value) {
        if (value == null) return "";
        String escaped = value.replace("\"", "\"\"");
        return "\"" + escaped + "\"";
    }

    private static class TrendAccumulator {
        long invoiceCount = 0;
        BigDecimal sales = BigDecimal.ZERO;
        BigDecimal received = BigDecimal.ZERO;
    }
}
