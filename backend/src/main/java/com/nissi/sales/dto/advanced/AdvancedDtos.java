package com.nissi.sales.dto.advanced;

import com.nissi.sales.dto.customer.CustomerDtos.CustomerResponse;
import com.nissi.sales.dto.invoice.InvoiceDtos.InvoiceSummaryResponse;
import com.nissi.sales.dto.payment.PaymentDtos.PaymentResponse;
import com.nissi.sales.dto.quotation.QuotationDtos.QuotationSummaryResponse;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class AdvancedDtos {

    private AdvancedDtos() {}

    public record ShopSettingsResponse(
            Long id,
            String shopCode,
            String shopName,
            String tagline,
            String ownerName,
            String mobile,
            String email,
            String address,
            String quotationPrefix,
            String invoicePrefix,
            String receiptPrefix,
            boolean autoSendWhatsapp
    ) {}

    public record UpdateShopSettingsRequest(
            @NotBlank(message = "Shop name is required") @Size(max = 160)
            String shopName,

            @NotBlank(message = "Tagline is required") @Size(max = 160)
            String tagline,

            @Email(message = "Invalid email format") @Size(max = 150)
            String email,

            @NotBlank(message = "Address is required")
            String address,

            @NotBlank(message = "Quotation prefix is required") @Size(max = 20)
            String quotationPrefix,

            @NotBlank(message = "Invoice prefix is required") @Size(max = 20)
            String invoicePrefix,

            @NotBlank(message = "Receipt prefix is required") @Size(max = 20)
            String receiptPrefix,

            Boolean autoSendWhatsapp
    ) {}

    public record AuditLogResponse(
            Long id,
            Long shopId,
            String actorRole,
            Long actorId,
            String action,
            String entityType,
            Long entityId,
            String detailsJson,
            Instant createdAt
    ) {}

    public record GlobalSearchResponse(
            String query,
            List<CustomerResponse> customers,
            List<QuotationSummaryResponse> quotations,
            List<InvoiceSummaryResponse> invoices,
            List<PaymentResponse> payments
    ) {}
}
