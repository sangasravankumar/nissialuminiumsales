package com.nissi.sales.dto.payment;

import com.nissi.sales.common.enums.PaymentMode;
import com.nissi.sales.common.enums.PaymentStatus;
import com.nissi.sales.common.enums.PaymentType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class PaymentDtos {

    private PaymentDtos() {}

    public record RecordPaymentRequest(
            @NotNull(message = "Invoice is required")
            Long invoiceId,

            @NotNull(message = "Payment date is required")
            LocalDate paymentDate,

            @NotNull(message = "Payment type is required")
            PaymentType paymentType,

            @NotNull(message = "Payment mode is required")
            PaymentMode paymentMode,

            @NotNull(message = "Payment amount is required")
            @DecimalMin(value = "0.01", message = "Payment amount must be greater than zero")
            BigDecimal amount,

            @Size(max = 100, message = "Reference number cannot exceed 100 characters")
            String referenceNumber,

            String notes
    ) {}

    public record PaymentResponse(
            Long id,
            String paymentNumber,
            String receiptNumber,
            LocalDate paymentDate,
            PaymentType paymentType,
            PaymentMode paymentMode,
            BigDecimal amount,
            String referenceNumber,
            String notes,
            Long invoiceId,
            String invoiceNumber,
            BigDecimal invoiceGrandTotal,
            BigDecimal invoiceAmountReceived,
            BigDecimal invoiceRemainingBalance,
            PaymentStatus invoicePaymentStatus,
            Long customerId,
            String customerName,
            String customerMobile,
            String customerWhatsapp,
            String siteName,
            Instant whatsappSentAt,
            Instant createdAt
    ) {}

    public record PaymentWhatsAppShareResponse(
            String paymentNumber,
            String receiptNumber,
            String invoiceNumber,
            String recipientNumber,
            String messageText,
            String whatsappUrl,
            boolean finalSettlement,
            String channel,
            String status,
            boolean pdfAttached,
            String externalMessageId,
            String errorMessage,
            Instant sentAt
    ) {}

    public record OutstandingCustomerSummary(
            Long customerId,
            String customerName,
            String customerMobile,
            String customerWhatsapp,
            String siteName,
            long pendingInvoiceCount,
            BigDecimal totalInvoicedAmount,
            BigDecimal totalReceivedAmount,
            BigDecimal totalPendingBalance,
            List<com.nissi.sales.dto.invoice.InvoiceDtos.InvoiceSummaryResponse> pendingInvoices
    ) {}

    public record OutstandingSummaryResponse(
            long totalPendingInvoices,
            BigDecimal totalOutstandingAmount,
            List<OutstandingCustomerSummary> customers
    ) {}
}
