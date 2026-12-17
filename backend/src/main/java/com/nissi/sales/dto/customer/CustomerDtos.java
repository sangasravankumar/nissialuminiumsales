package com.nissi.sales.dto.customer;

import com.nissi.sales.dto.feedback.FeedbackDtos.FeedbackItemResponse;
import com.nissi.sales.dto.invoice.InvoiceDtos.InvoiceSummaryResponse;
import com.nissi.sales.dto.payment.PaymentDtos.PaymentResponse;
import com.nissi.sales.dto.quotation.QuotationDtos.QuotationSummaryResponse;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class CustomerDtos {

    private CustomerDtos() {}

    public record CustomerRequest(
            @NotBlank(message = "Customer name is required")
            @Size(max = 140)
            String name,

            @NotBlank(message = "Mobile number is required")
            @Pattern(regexp = "^(\\+91)?[6-9]\\d{9}$", message = "Enter a valid 10-digit Indian mobile number")
            String mobile,

            @Pattern(regexp = "^$|^(\\+91)?[6-9]\\d{9}$", message = "Enter a valid 10-digit WhatsApp number")
            String whatsappNumber,

            @Email(message = "Invalid email format")
            @Size(max = 150)
            String email,

            String address,

            @Size(max = 180)
            String siteName,

            String notes
    ) {}

    public record CustomerResponse(
            Long id,
            String name,
            String mobile,
            String whatsappNumber,
            String email,
            String address,
            String siteName,
            String notes,
            long quotationCount,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record CustomerHistoryResponse(
            CustomerResponse customer,
            long totalQuotations,
            long acceptedQuotations,
            long rejectedQuotations,
            long pendingQuotations,
            BigDecimal totalAcceptedAmount,
            long totalInvoices,
            BigDecimal totalInvoicedAmount,
            BigDecimal totalAdvancePayments,
            BigDecimal totalAmountReceived,
            BigDecimal totalPendingAmount,
            List<QuotationSummaryResponse> quotations,
            List<InvoiceSummaryResponse> invoices,
            List<PaymentResponse> payments,
            List<FeedbackItemResponse> feedbacks
    ) {}
}
