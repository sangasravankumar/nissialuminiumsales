package com.nissi.sales.dto.invoice;

import com.nissi.sales.common.enums.PaymentStatus;
import com.nissi.sales.dto.quotation.QuotationDtos.QuotationMeasurementResponse;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class InvoiceDtos {

    private InvoiceDtos() {}

    public record CreateInvoiceRequest(
            LocalDate invoiceDate,
            LocalDate dueDate,
            String termsAndConditions,
            String notes
    ) {}

    public record InvoiceItemResponse(
            Long id,
            Integer serialNo,
            String description,
            String dimensionsLabel,
            String unit,
            BigDecimal totalQuantity,
            BigDecimal rate,
            BigDecimal calculatedAmount,
            BigDecimal finalAmount,
            boolean manualOverride,
            List<QuotationMeasurementResponse> measurements
    ) {}

    public record InvoiceSummaryResponse(
            Long id,
            String invoiceNumber,
            LocalDate invoiceDate,
            LocalDate dueDate,
            PaymentStatus paymentStatus,
            Long quotationId,
            String quotationNumber,
            Long customerId,
            String customerName,
            String customerMobile,
            String customerWhatsapp,
            String siteName,
            BigDecimal grandTotal,
            BigDecimal amountReceived,
            BigDecimal remainingBalance,
            Instant whatsappSentAt,
            Instant createdAt
    ) {}

    public record InvoiceResponse(
            Long id,
            String invoiceNumber,
            LocalDate invoiceDate,
            LocalDate dueDate,
            PaymentStatus paymentStatus,
            Long quotationId,
            String quotationNumber,
            String shopName,
            String shopTagline,
            String shopAddress,
            String shopMobile,
            Long customerId,
            String customerName,
            String customerMobile,
            String customerWhatsapp,
            String customerAddress,
            String siteName,
            BigDecimal subtotal,
            BigDecimal discountAmount,
            BigDecimal additionalCharges,
            BigDecimal grandTotal,
            BigDecimal advancePayment,
            BigDecimal amountReceived,
            BigDecimal remainingBalance,
            boolean workCompleted,
            Instant workCompletedAt,
            String feedbackUrl,
            Instant feedbackRequestedAt,
            String termsAndConditions,
            String notes,
            Instant whatsappSentAt,
            List<InvoiceItemResponse> items,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record InvoiceWhatsAppShareResponse(
            String invoiceNumber,
            String recipientNumber,
            String messageText,
            String whatsappUrl,
            String channel,
            String status,
            boolean pdfAttached,
            String externalMessageId,
            String errorMessage,
            Instant sentAt
    ) {}

    public record FeedbackWhatsAppShareResponse(
            String invoiceNumber,
            String recipientNumber,
            String feedbackUrl,
            String messageText,
            String whatsappUrl,
            String channel,
            String status,
            String externalMessageId,
            String errorMessage,
            Instant sentAt
    ) {}
}
