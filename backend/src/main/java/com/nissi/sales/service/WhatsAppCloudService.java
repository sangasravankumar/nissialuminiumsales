package com.nissi.sales.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.nissi.sales.common.util.PhoneUtils;
import com.nissi.sales.dto.whatsapp.WhatsAppDtos.*;
import com.nissi.sales.entity.Customer;
import com.nissi.sales.entity.Shop;
import com.nissi.sales.entity.WhatsAppMessage;
import com.nissi.sales.repository.WhatsAppMessageRepository;
import com.nissi.sales.security.SecurityUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
public class WhatsAppCloudService {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppCloudService.class);

    private final RestClient whatsAppRestClient;
    private final WhatsAppMessageRepository whatsAppMessageRepository;
    private final boolean cloudEnabled;
    private final String apiBaseUrl;
    private final String phoneNumberId;
    private final String accessToken;

    public WhatsAppCloudService(
            RestClient whatsAppRestClient,
            WhatsAppMessageRepository whatsAppMessageRepository,
            @Value("${app.whatsapp.cloud-enabled:false}") boolean cloudEnabled,
            @Value("${app.whatsapp.api-base-url:https://graph.facebook.com/v21.0}") String apiBaseUrl,
            @Value("${app.whatsapp.phone-number-id:}") String phoneNumberId,
            @Value("${app.whatsapp.access-token:}") String accessToken) {
        this.whatsAppRestClient = whatsAppRestClient;
        this.whatsAppMessageRepository = whatsAppMessageRepository;
        this.cloudEnabled = cloudEnabled;
        this.apiBaseUrl = apiBaseUrl;
        this.phoneNumberId = phoneNumberId;
        this.accessToken = accessToken;
    }

    public boolean isCloudReady() {
        return cloudEnabled && StringUtils.hasText(phoneNumberId) && StringUtils.hasText(accessToken);
    }

    public WhatsAppStatusResponse getStatus() {
        boolean configured = StringUtils.hasText(phoneNumberId) && StringUtils.hasText(accessToken);
        String masked = StringUtils.hasText(phoneNumberId) && phoneNumberId.length() > 4
                ? "****" + phoneNumberId.substring(phoneNumberId.length() - 4)
                : (StringUtils.hasText(phoneNumberId) ? "****" : "Not configured");
        return new WhatsAppStatusResponse(cloudEnabled, configured, apiBaseUrl, masked);
    }

    @Transactional(readOnly = true)
    public List<WhatsAppMessageLogResponse> listMessages(String referenceType) {
        Long shopId = SecurityUtils.requireShopId();
        return whatsAppMessageRepository.findRecentByShopId(shopId, referenceType).stream()
                .map(w -> new WhatsAppMessageLogResponse(
                        w.getId(),
                        w.getReferenceType(),
                        w.getReferenceId(),
                        w.getCustomer() != null ? w.getCustomer().getId() : null,
                        w.getCustomer() != null ? w.getCustomer().getName() : null,
                        w.getRecipientNumber(),
                        w.getMessageBody(),
                        w.getChannel(),
                        w.getStatus(),
                        w.isPdfAttached(),
                        w.getExternalMessageId(),
                        w.getMediaId(),
                        w.getErrorMessage(),
                        w.getSentAt()
                ))
                .toList();
    }

    /**
     * Dispatches a message (and optional PDF document) via WhatsApp Business Cloud API when enabled & configured,
     * otherwise records a WA_LINK fallback URL so shop owners can still send via WhatsApp Web/App.
     */
    @Transactional
    public WhatsAppDispatchResult dispatchMessage(
            Shop shop,
            Customer customer,
            String referenceType,
            Long referenceId,
            String rawRecipientNumber,
            String messageText,
            byte[] pdfBytes,
            String pdfFilename) {

        String waNumber = PhoneUtils.toWhatsAppCountryNumber(rawRecipientNumber);
        String waLink = "https://wa.me/" + waNumber + "?text="
                + URLEncoder.encode(messageText, StandardCharsets.UTF_8);

        Instant now = Instant.now();
        WhatsAppMessage record = new WhatsAppMessage();
        record.setShop(shop);
        record.setCustomer(customer);
        record.setReferenceType(referenceType);
        record.setReferenceId(referenceId);
        record.setRecipientNumber(waNumber);
        record.setMessageBody(messageText);
        record.setSentAt(now);

        boolean canUseCloud = cloudEnabled && StringUtils.hasText(phoneNumberId) && StringUtils.hasText(accessToken);
        if (!canUseCloud) {
            record.setChannel("WA_LINK");
            record.setStatus("INITIATED");
            record.setPdfAttached(false);
            whatsAppMessageRepository.save(record);
            return new WhatsAppDispatchResult(waNumber, "WA_LINK", "INITIATED", waLink, null, null, false, null, now);
        }

        record.setChannel("CLOUD_API");
        try {
            String mediaId = null;
            boolean pdfAttached = false;
            if (pdfBytes != null && pdfBytes.length > 0 && StringUtils.hasText(pdfFilename)) {
                mediaId = uploadPdfMedia(pdfBytes, pdfFilename);
                pdfAttached = StringUtils.hasText(mediaId);
            }

            String externalMessageId = pdfAttached
                    ? sendDocumentMessage(waNumber, mediaId, pdfFilename, messageText)
                    : sendTextMessage(waNumber, messageText);

            record.setStatus("SENT");
            record.setMediaId(mediaId);
            record.setPdfAttached(pdfAttached);
            record.setExternalMessageId(externalMessageId);
            whatsAppMessageRepository.save(record);

            return new WhatsAppDispatchResult(waNumber, "CLOUD_API", "SENT", waLink, externalMessageId, mediaId, pdfAttached, null, now);
        } catch (Exception ex) {
            log.warn("WhatsApp Cloud API send failed for {} #{}: {}", referenceType, referenceId, ex.getMessage());
            record.setStatus("FAILED");
            record.setPdfAttached(false);
            record.setErrorMessage(ex.getMessage());
            whatsAppMessageRepository.save(record);

            return new WhatsAppDispatchResult(waNumber, "CLOUD_API", "FAILED", waLink, null, null, false, ex.getMessage(), now);
        }
    }

    private String uploadPdfMedia(byte[] pdfBytes, String filename) {
        ByteArrayResource resource = new ByteArrayResource(pdfBytes) {
            @Override
            public String getFilename() {
                return filename;
            }
        };

        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("messaging_product", "whatsapp");
        form.add("type", "application/pdf");
        form.add("file", resource);

        JsonNode res = whatsAppRestClient.post()
                .uri("/{phoneNumberId}/media", phoneNumberId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(form)
                .retrieve()
                .body(JsonNode.class);

        if (res == null || !res.hasNonNull("id")) {
            throw new IllegalStateException("Meta media upload did not return a media id");
        }
        return res.get("id").asText();
    }

    private String sendDocumentMessage(String recipient, String mediaId, String filename, String caption) {
        Map<String, Object> payload = Map.of(
                "messaging_product", "whatsapp",
                "recipient_type", "individual",
                "to", recipient,
                "type", "document",
                "document", Map.of(
                        "id", mediaId,
                        "filename", filename,
                        "caption", caption
                )
        );
        return postMessagePayload(payload);
    }

    private String sendTextMessage(String recipient, String body) {
        Map<String, Object> payload = Map.of(
                "messaging_product", "whatsapp",
                "recipient_type", "individual",
                "to", recipient,
                "type", "text",
                "text", Map.of(
                        "preview_url", true,
                        "body", body
                )
        );
        return postMessagePayload(payload);
    }

    private String postMessagePayload(Map<String, Object> payload) {
        JsonNode res = whatsAppRestClient.post()
                .uri("/{phoneNumberId}/messages", phoneNumberId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .contentType(MediaType.APPLICATION_JSON)
                .body(payload)
                .retrieve()
                .body(JsonNode.class);

        if (res != null && res.has("messages") && res.get("messages").isArray() && !res.get("messages").isEmpty()) {
            return res.get("messages").get(0).path("id").asText(null);
        }
        return null;
    }
}
