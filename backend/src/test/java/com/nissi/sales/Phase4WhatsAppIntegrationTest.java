package com.nissi.sales;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class Phase4WhatsAppIntegrationTest {

    private static HttpServer mockMetaServer;
    private static final AtomicInteger mediaUploads = new AtomicInteger(0);
    private static final AtomicInteger messageSends = new AtomicInteger(0);

    @DynamicPropertySource
    static void registerProperties(DynamicPropertyRegistry registry) throws IOException {
        mockMetaServer = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        mockMetaServer.createContext("/v21.0/99887766/media", exchange -> {
            exchange.getRequestBody().readAllBytes();
            int count = mediaUploads.incrementAndGet();
            byte[] resp = ("{\"id\":\"media-" + count + "\"}").getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, resp.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(resp);
            }
        });
        mockMetaServer.createContext("/v21.0/99887766/messages", exchange -> {
            exchange.getRequestBody().readAllBytes();
            int count = messageSends.incrementAndGet();
            byte[] resp = ("{\"messaging_product\":\"whatsapp\",\"messages\":[{\"id\":\"wamid.test." + count + "\"}]}")
                    .getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, resp.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(resp);
            }
        });
        mockMetaServer.start();

        int port = mockMetaServer.getAddress().getPort();
        registry.add("app.whatsapp.cloud-enabled", () -> "true");
        registry.add("app.whatsapp.api-base-url", () -> "http://127.0.0.1:" + port + "/v21.0");
        registry.add("app.whatsapp.phone-number-id", () -> "99887766");
        registry.add("app.whatsapp.access-token", () -> "test-meta-token");
    }

    @AfterAll
    static void stopServer() {
        if (mockMetaServer != null) {
            mockMetaServer.stop(0);
        }
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void cloudApiPdfDeliveryAndFeedbackLinkRules() throws Exception {
        mediaUploads.set(0);
        messageSends.set(0);

        String adminToken = extractData(mockMvc.perform(post("/api/v1/auth/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"admin@nissialuminium.com\",\"password\":\"Admin@12345\"}"))
                .andExpect(status().isOk())
                .andReturn()).get("token").asText();

        mockMvc.perform(post("/api/v1/admin/shops")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "shopName": "Nissi Cloud Shop",
                                  "ownerName": "Karun",
                                  "mobile": "9876700001",
                                  "address": "Vijayawada",
                                  "temporaryPassword": "TempPass@1"
                                }
                                """))
                .andExpect(status().isCreated());

        String tempToken = extractData(mockMvc.perform(post("/api/v1/auth/shop/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mobile\":\"9876700001\",\"password\":\"TempPass@1\"}"))
                .andExpect(status().isOk())
                .andReturn()).get("token").asText();

        String shopToken = extractData(mockMvc.perform(post("/api/v1/auth/shop/change-password")
                        .header("Authorization", "Bearer " + tempToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"TempPass@1\",\"newPassword\":\"CloudPass@123\"}"))
                .andExpect(status().isOk())
                .andReturn()).get("token").asText();

        // Check WhatsApp Cloud status endpoint
        mockMvc.perform(get("/api/v1/shop/whatsapp/status")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.cloudApiEnabled").value(true))
                .andExpect(jsonPath("$.data.configured").value(true));

        // Create Customer + Quotation
        long customerId = extractData(mockMvc.perform(post("/api/v1/shop/customers")
                        .header("Authorization", "Bearer " + shopToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Prakash Rao",
                                  "mobile": "9777711111",
                                  "whatsappNumber": "9777711111",
                                  "siteName": "Apex Towers"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn()).get("id").asLong();

        long quotationId = extractData(mockMvc.perform(post("/api/v1/shop/quotations")
                        .header("Authorization", "Bearer " + shopToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "customerId": %d,
                                  "quotationDate": "2026-12-17",
                                  "items": [
                                    {
                                      "description": "Sliding Window",
                                      "unit": "SFT",
                                      "rate": 400,
                                      "measurements": [{ "width": 5, "height": 5, "pieces": 1 }]
                                    }
                                  ]
                                }
                                """.formatted(customerId)))
                .andExpect(status().isCreated())
                .andReturn()).get("id").asLong();

        // 1. Send Quotation PDF via Cloud API
        mockMvc.perform(post("/api/v1/shop/quotations/" + quotationId + "/whatsapp-share")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.channel").value("CLOUD_API"))
                .andExpect(jsonPath("$.data.status").value("SENT"))
                .andExpect(jsonPath("$.data.pdfAttached").value(true))
                .andExpect(jsonPath("$.data.externalMessageId").value("wamid.test.1"));

        // Accept quotation & create invoice (₹10,000)
        mockMvc.perform(patch("/api/v1/shop/quotations/" + quotationId + "/status")
                        .header("Authorization", "Bearer " + shopToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"ACCEPTED\"}"))
                .andExpect(status().isOk());

        long invoiceId = extractData(mockMvc.perform(post("/api/v1/shop/invoices/from-quotation/" + quotationId)
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isCreated())
                .andReturn()).get("id").asLong();

        // 2. Send Invoice PDF via Cloud API
        mockMvc.perform(post("/api/v1/shop/invoices/" + invoiceId + "/whatsapp-share")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.channel").value("CLOUD_API"))
                .andExpect(jsonPath("$.data.status").value("SENT"))
                .andExpect(jsonPath("$.data.pdfAttached").value(true));

        // 3. Feedback link blocked before work completed & full payment
        mockMvc.perform(post("/api/v1/shop/invoices/" + invoiceId + "/send-feedback-link")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isBadRequest());

        // Mark work completed -> still blocked because invoice is UNPAID
        mockMvc.perform(post("/api/v1/shop/invoices/" + invoiceId + "/complete-work")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.workCompleted").value(true));

        mockMvc.perform(post("/api/v1/shop/invoices/" + invoiceId + "/send-feedback-link")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isBadRequest());

        // Pay full ₹10,000 & send receipt PDF via Cloud API
        long paymentId = extractData(mockMvc.perform(post("/api/v1/shop/payments")
                        .header("Authorization", "Bearer " + shopToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "invoiceId": %d,
                                  "paymentDate": "2026-12-17",
                                  "paymentType": "FINAL",
                                  "paymentMode": "UPI",
                                  "amount": 10000,
                                  "referenceNumber": "UTR-CLOUD-1"
                                }
                                """.formatted(invoiceId)))
                .andExpect(status().isCreated())
                .andReturn()).get("id").asLong();

        mockMvc.perform(post("/api/v1/shop/payments/" + paymentId + "/whatsapp-share")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.channel").value("CLOUD_API"))
                .andExpect(jsonPath("$.data.pdfAttached").value(true))
                .andExpect(jsonPath("$.data.finalSettlement").value(true));

        // 4. Now Feedback link succeeds via Cloud API
        mockMvc.perform(post("/api/v1/shop/invoices/" + invoiceId + "/send-feedback-link")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.channel").value("CLOUD_API"))
                .andExpect(jsonPath("$.data.status").value("SENT"))
                .andExpect(jsonPath("$.data.feedbackUrl").value(org.hamcrest.Matchers.containsString("/feedback/")));

        assertThat(mediaUploads.get()).isEqualTo(3); // Quotation PDF + Invoice PDF + Receipt PDF
        assertThat(messageSends.get()).isEqualTo(4); // Quote + Invoice + Payment + Feedback Link

        // 5. WhatsApp message logs endpoint lists all 4 dispatches
        mockMvc.perform(get("/api/v1/shop/whatsapp/messages")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(4));
    }

    private JsonNode extractData(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("data");
    }
}
