package com.nissi.sales;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.ByteArrayInputStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Verifies the complete Nissi Aluminium Works lifecycle end-to-end:
 * Super Admin -> Shop Provisioning -> Shop Owner Password Change -> Customer Visit ->
 * Quotation (Cash Bill math) -> PDF -> WhatsApp -> Public Accept & Rejected Preservation ->
 * Invoice -> Advance/Partial/Final Payments -> Receipts -> Work Completion ->
 * Customer Feedback -> Reports (Summary, CSV, Excel) -> Global Search -> Audit Logs -> Backup.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class FullSystemEndToEndTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void completeBusinessLifecycleFromVisitToFeedbackAndReports() throws Exception {
        // 1. Super Admin Login & Shop Creation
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
                                  "shopName": "Nissi Aluminium Works",
                                  "tagline": "Sales & Services",
                                  "ownerName": "Karun",
                                  "mobile": "9876543210",
                                  "email": "karun@nissialuminium.com",
                                  "address": "Main Road, Vijayawada",
                                  "quotationPrefix": "NAW-QUO",
                                  "temporaryPassword": "FirstLogin@1"
                                }
                                """))
                .andExpect(status().isCreated());

        // 2. Shop Owner First Login & Mandatory Password Change
        String tempToken = extractData(mockMvc.perform(post("/api/v1/auth/shop/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mobile\":\"9876543210\",\"password\":\"FirstLogin@1\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.mustChangePassword").value(true))
                .andReturn()).get("token").asText();

        String shopToken = extractData(mockMvc.perform(post("/api/v1/auth/shop/change-password")
                        .header("Authorization", "Bearer " + tempToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"FirstLogin@1\",\"newPassword\":\"KarunShop@2026\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.mustChangePassword").value(false))
                .andReturn()).get("token").asText();

        // 3. Customer Registration
        long customerId = extractData(mockMvc.perform(post("/api/v1/shop/customers")
                        .header("Authorization", "Bearer " + shopToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Raghavaiah",
                                  "mobile": "9123400001",
                                  "whatsappNumber": "9123400001",
                                  "address": "Auto Nagar, Vijayawada",
                                  "siteName": "Sri Sai Arcade",
                                  "notes": "Urgent installation"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn()).get("id").asLong();

        // 4. Quotation 1 (Rejected quotation preserved permanently)
        JsonNode rejectedQuo = extractData(mockMvc.perform(post("/api/v1/shop/quotations")
                        .header("Authorization", "Bearer " + shopToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "customerId": %d,
                                  "quotationDate": "2026-12-16",
                                  "items": [
                                    { "description": "Standard Door", "unit": "SFT", "rate": 420, "measurements": [{ "width": 7, "height": 3, "pieces": 1 }] }
                                  ]
                                }
                                """.formatted(customerId)))
                .andExpect(status().isCreated())
                .andReturn());
        String rejToken = rejectedQuo.get("publicReviewUrl").asText();
        rejToken = rejToken.substring(rejToken.lastIndexOf("/") + 1);

        mockMvc.perform(post("/api/v1/public/quotations/" + rejToken + "/respond")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accept\": false, \"rejectionReason\": \"Need three track partition instead\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("REJECTED"));

        // 5. Quotation 2 (Exact Section 6 Cash Bill Example: ₹10,800 + 112 SFT * ₹360 = ₹51,120)
        JsonNode acceptedQuo = extractData(mockMvc.perform(post("/api/v1/shop/quotations")
                        .header("Authorization", "Bearer " + shopToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "customerId": %d,
                                  "quotationDate": "2026-12-17",
                                  "advanceExpected": 20000,
                                  "items": [
                                    {
                                      "description": "Mesh Frames",
                                      "dimensionsLabel": "57 x 190",
                                      "unit": "Nos",
                                      "totalQuantity": 1,
                                      "rate": 10800,
                                      "manualOverride": true,
                                      "finalAmount": 10800
                                    },
                                    {
                                      "description": "Three Track Partition",
                                      "unit": "SFT",
                                      "rate": 360,
                                      "measurements": [
                                        { "label": "Section 1", "width": 7, "height": 4, "pieces": 1 },
                                        { "label": "Section 2", "width": 12, "height": 7, "pieces": 1 }
                                      ]
                                    }
                                  ]
                                }
                                """.formatted(customerId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.quotationNumber").value("NAW-QUO-002"))
                .andExpect(jsonPath("$.data.grandTotal").value(51120.00))
                .andReturn());

        long quotationId = acceptedQuo.get("id").asLong();
        String acceptToken = acceptedQuo.get("publicReviewUrl").asText();
        acceptToken = acceptToken.substring(acceptToken.lastIndexOf("/") + 1);

        // Quotation PDF & WhatsApp share
        byte[] qPdf = mockMvc.perform(get("/api/v1/shop/quotations/" + quotationId + "/pdf")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(new String(qPdf, 0, 4)).isEqualTo("%PDF");

        mockMvc.perform(post("/api/v1/shop/quotations/" + quotationId + "/whatsapp-share")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.whatsappUrl").value(org.hamcrest.Matchers.containsString("NAW-QUO-002")));

        // Customer accepts via public link
        mockMvc.perform(post("/api/v1/public/quotations/" + acceptToken + "/respond")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accept\": true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ACCEPTED"));

        // 6. Invoice Generation & PDF
        long invoiceId = extractData(mockMvc.perform(post("/api/v1/shop/invoices/from-quotation/" + quotationId)
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.invoiceNumber").value("NAW-INV-001"))
                .andExpect(jsonPath("$.data.grandTotal").value(51120.00))
                .andReturn()).get("id").asLong();

        byte[] invPdf = mockMvc.perform(get("/api/v1/shop/invoices/" + invoiceId + "/pdf")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(new String(invPdf, 0, 4)).isEqualTo("%PDF");

        // 7. Payments: Advance (20,000) -> Partial (15,000) -> Final (16,120)
        long p1 = recordPayment(shopToken, invoiceId, "2026-12-17", "ADVANCE", "UPI", 20000, "UTR-E2E-1", 31120.00, "PARTIALLY_PAID");
        recordPayment(shopToken, invoiceId, "2026-12-18", "PARTIAL", "CASH", 15000, null, 16120.00, "PARTIALLY_PAID");
        long p3 = recordPayment(shopToken, invoiceId, "2026-12-19", "FINAL", "BANK_TRANSFER", 16120, "NEFT-E2E-3", 0.00, "FULLY_PAID");

        byte[] rcpPdf = mockMvc.perform(get("/api/v1/shop/payments/" + p1 + "/receipt-pdf")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(new String(rcpPdf, 0, 4)).isEqualTo("%PDF");

        mockMvc.perform(post("/api/v1/shop/payments/" + p3 + "/whatsapp-share")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.finalSettlement").value(true));

        // 8. Work Completion -> Feedback Link -> Customer Rating
        mockMvc.perform(post("/api/v1/shop/invoices/" + invoiceId + "/complete-work")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.workCompleted").value(true));

        String fbUrl = extractData(mockMvc.perform(post("/api/v1/shop/invoices/" + invoiceId + "/send-feedback-link")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andReturn()).get("feedbackUrl").asText();
        String fbToken = fbUrl.substring(fbUrl.lastIndexOf("/") + 1);

        mockMvc.perform(post("/api/v1/public/feedback/" + fbToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "overallRating": 5,
                                  "serviceQuality": 5,
                                  "workQuality": 5,
                                  "timeliness": 5,
                                  "comments": "Excellent aluminium partition & mesh work!"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.alreadySubmitted").value(true));

        // 9. Verify Dashboard, Customer History, Global Search, Excel Report, Audit Logs & Backup
        mockMvc.perform(get("/api/v1/shop/dashboard?range=ALL")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalCustomers").value(1))
                .andExpect(jsonPath("$.data.totalQuotations").value(2))
                .andExpect(jsonPath("$.data.acceptedQuotations").value(1))
                .andExpect(jsonPath("$.data.rejectedQuotations").value(1))
                .andExpect(jsonPath("$.data.totalInvoices").value(1))
                .andExpect(jsonPath("$.data.fullyPaidInvoices").value(1))
                .andExpect(jsonPath("$.data.totalAmountReceived").value(51120.00))
                .andExpect(jsonPath("$.data.totalAdvancePayments").value(20000.00))
                .andExpect(jsonPath("$.data.totalPendingPayments").value(0.00));

        mockMvc.perform(get("/api/v1/shop/customers/" + customerId + "/history")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.quotations.length()").value(2))
                .andExpect(jsonPath("$.data.invoices.length()").value(1))
                .andExpect(jsonPath("$.data.payments.length()").value(3))
                .andExpect(jsonPath("$.data.feedbacks.length()").value(1));

        mockMvc.perform(get("/api/v1/shop/search?q=Raghavaiah")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.customers.length()").value(1))
                .andExpect(jsonPath("$.data.quotations.length()").value(2))
                .andExpect(jsonPath("$.data.invoices.length()").value(1))
                .andExpect(jsonPath("$.data.payments.length()").value(3));

        byte[] xlsxBytes = mockMvc.perform(get("/api/v1/shop/reports/export/excel?period=ALL")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        try (XSSFWorkbook wb = new XSSFWorkbook(new ByteArrayInputStream(xlsxBytes))) {
            assertThat(wb.getNumberOfSheets()).isEqualTo(5);
        }

        mockMvc.perform(get("/api/v1/shop/audit-logs")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(org.hamcrest.Matchers.greaterThanOrEqualTo(8)));

        mockMvc.perform(get("/api/v1/shop/backup/export")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customers.length()").value(1))
                .andExpect(jsonPath("$.invoices.length()").value(1))
                .andExpect(jsonPath("$.payments.length()").value(3));
    }

    private long recordPayment(String shopToken, long invoiceId, String date, String type, String mode,
                               double amount, String ref, double expectedRemaining, String expectedStatus) throws Exception {
        String refPart = ref != null ? "\"referenceNumber\": \"%s\",".formatted(ref) : "";
        MvcResult res = mockMvc.perform(post("/api/v1/shop/payments")
                        .header("Authorization", "Bearer " + shopToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "invoiceId": %d,
                                  "paymentDate": "%s",
                                  "paymentType": "%s",
                                  "paymentMode": "%s",
                                  %s
                                  "amount": %s
                                }
                                """.formatted(invoiceId, date, type, mode, refPart, amount)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.invoiceRemainingBalance").value(expectedRemaining))
                .andExpect(jsonPath("$.data.invoicePaymentStatus").value(expectedStatus))
                .andReturn();
        return extractData(res).get("id").asLong();
    }

    private JsonNode extractData(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("data");
    }
}
