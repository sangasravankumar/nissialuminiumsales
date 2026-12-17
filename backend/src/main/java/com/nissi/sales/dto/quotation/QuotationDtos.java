package com.nissi.sales.dto.quotation;

import com.nissi.sales.common.enums.QuotationStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class QuotationDtos {

    private QuotationDtos() {}

    public record MeasurementRequest(
            String label,
            @NotNull(message = "Width is required") @DecimalMin(value = "0.01", message = "Width must be > 0")
            BigDecimal width,
            @NotNull(message = "Height is required") @DecimalMin(value = "0.01", message = "Height must be > 0")
            BigDecimal height,
            @Min(value = 1, message = "Pieces must be at least 1")
            Integer pieces
    ) {}

    public record QuotationItemRequest(
            @NotBlank(message = "Product / work description is required")
            @Size(max = 255)
            String description,

            @Size(max = 120)
            String dimensionsLabel,

            @NotBlank(message = "Unit is required")
            @Size(max = 30)
            String unit,

            @DecimalMin(value = "0.00", message = "Quantity cannot be negative")
            BigDecimal totalQuantity,

            @NotNull(message = "Rate is required")
            @DecimalMin(value = "0.00", message = "Rate cannot be negative")
            BigDecimal rate,

            boolean manualOverride,

            @DecimalMin(value = "0.00", message = "Final amount cannot be negative")
            BigDecimal finalAmount,

            @Valid
            List<MeasurementRequest> measurements
    ) {}

    public record QuotationRequest(
            @NotNull(message = "Customer is required")
            Long customerId,

            @NotNull(message = "Quotation date is required")
            LocalDate quotationDate,

            LocalDate validUntil,

            @DecimalMin(value = "0.00", message = "Discount cannot be negative")
            BigDecimal discountAmount,

            @DecimalMin(value = "0.00", message = "Additional charges cannot be negative")
            BigDecimal additionalCharges,

            @DecimalMin(value = "0.00", message = "Advance expected cannot be negative")
            BigDecimal advanceExpected,

            String termsAndConditions,
            String notes,

            @NotEmpty(message = "At least one quotation item is required")
            @Valid
            List<QuotationItemRequest> items
    ) {}

    public record QuotationMeasurementResponse(
            Long id,
            Integer sortOrder,
            String label,
            BigDecimal width,
            BigDecimal height,
            Integer pieces,
            BigDecimal areaOrQty
    ) {}

    public record QuotationItemResponse(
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

    public record QuotationSummaryResponse(
            Long id,
            String quotationNumber,
            LocalDate quotationDate,
            LocalDate validUntil,
            QuotationStatus status,
            Long customerId,
            String customerName,
            String customerMobile,
            String customerWhatsapp,
            String siteName,
            BigDecimal grandTotal,
            Instant whatsappSentAt,
            Instant respondedAt,
            String rejectionReason,
            Instant createdAt
    ) {}

    public record QuotationResponse(
            Long id,
            String quotationNumber,
            LocalDate quotationDate,
            LocalDate validUntil,
            QuotationStatus status,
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
            BigDecimal advanceExpected,
            String termsAndConditions,
            String notes,
            String publicReviewUrl,
            Instant whatsappSentAt,
            Instant respondedAt,
            String rejectionReason,
            Long invoiceId,
            String invoiceNumber,
            List<QuotationItemResponse> items,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record QuotationStatusUpdateRequest(
            @NotNull(message = "Status is required")
            QuotationStatus status,
            String rejectionReason
    ) {}

    public record WhatsAppShareResponse(
            String quotationNumber,
            String recipientNumber,
            String messageText,
            String whatsappUrl,
            String publicReviewUrl,
            String channel,
            String status,
            boolean pdfAttached,
            String externalMessageId,
            String errorMessage,
            Instant sentAt
    ) {}

    public record PublicQuotationResponse(
            String quotationNumber,
            LocalDate quotationDate,
            LocalDate validUntil,
            QuotationStatus status,
            boolean expired,
            String shopName,
            String shopTagline,
            String shopAddress,
            String shopMobile,
            String customerName,
            String siteName,
            BigDecimal subtotal,
            BigDecimal discountAmount,
            BigDecimal additionalCharges,
            BigDecimal grandTotal,
            BigDecimal advanceExpected,
            String termsAndConditions,
            String notes,
            Instant respondedAt,
            String rejectionReason,
            List<QuotationItemResponse> items
    ) {}

    public record PublicQuotationDecisionRequest(
            @NotNull(message = "Decision is required")
            Boolean accept,
            String rejectionReason
    ) {}
}
