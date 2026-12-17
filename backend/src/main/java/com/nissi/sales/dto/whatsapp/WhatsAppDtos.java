package com.nissi.sales.dto.whatsapp;

import java.time.Instant;

public final class WhatsAppDtos {

    private WhatsAppDtos() {}

    public record WhatsAppStatusResponse(
            boolean cloudApiEnabled,
            boolean configured,
            String apiBaseUrl,
            String phoneNumberIdMasked
    ) {}

    public record WhatsAppMessageLogResponse(
            Long id,
            String referenceType,
            Long referenceId,
            Long customerId,
            String customerName,
            String recipientNumber,
            String messageBody,
            String channel,
            String status,
            boolean pdfAttached,
            String externalMessageId,
            String mediaId,
            String errorMessage,
            Instant sentAt
    ) {}

    public record WhatsAppDispatchResult(
            String recipientNumber,
            String channel,
            String status,
            String whatsappUrl,
            String externalMessageId,
            String mediaId,
            boolean pdfAttached,
            String errorMessage,
            Instant sentAt
    ) {}
}
