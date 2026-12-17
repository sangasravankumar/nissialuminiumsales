package com.nissi.sales;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class Phase5FeedbackAndReportsIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void customerFeedbackResubmissionProtectionAndReports() throws Exception {
        String adminToken = extractData(mockMvc.perform(post("/api/v1/auth/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"admin@nissialuminium.com\",\"password\":\"Admin@12345\"}"))
                .andExpect(status().isOk())
                .andReturn()).get("token").asText();

        createShop(adminToken, "Nissi Shop 1", "9876800001", "TempPass@1");
        createShop(adminToken, "Nissi Shop 2", "9876800002", "TempPass@2");

        String shop1Token = loginAndChangeShopPassword("9876800001", "TempPass@1", "Shop1Pass@123");
        String shop2Token = loginAndChangeShopPassword("9876800002", "TempPass@2", "Shop2Pass@123");

        // Customer -> Quotation -> Accept -> Invoice -> Full Payment -> Work Complete -> Feedback Link
        long customerId = extractData(mockMvc.perform(post("/api/v1/shop/customers")
                        .header("Authorization", "Bearer " + shop1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Anitha Devi",
                                  "mobile": "9666611111",
                                  "whatsappNumber": "9666611111",
                                  "siteName": "Lotus Heights"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn()).get("id").asLong();

        long quotationId = extractData(mockMvc.perform(post("/api/v1/shop/quotations")
                        .header("Authorization", "Bearer " + shop1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "customerId": %d,
                                  "quotationDate": "2026-12-17",
                                  "items": [
                                    {
                                      "description": "Glass Partition",
                                      "unit": "SFT",
                                      "rate": 500,
                                      "measurements": [{ "width": 10, "height": 5, "pieces": 1 }]
                                    }
                                  ]
                                }
                                """.formatted(customerId)))
                .andExpect(status().isCreated())
                .andReturn()).get("id").asLong();

        mockMvc.perform(patch("/api/v1/shop/quotations/" + quotationId + "/status")
                        .header("Authorization", "Bearer " + shop1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"ACCEPTED\"}"))
                .andExpect(status().isOk());

        long invoiceId = extractData(mockMvc.perform(post("/api/v1/shop/invoices/from-quotation/" + quotationId)
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isCreated())
                .andReturn()).get("id").asLong();

        mockMvc.perform(post("/api/v1/shop/payments")
                        .header("Authorization", "Bearer " + shop1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "invoiceId": %d,
                                  "paymentDate": "2026-12-17",
                                  "paymentType": "FINAL",
                                  "paymentMode": "UPI",
                                  "amount": 25000,
                                  "referenceNumber": "UTR-FB-1"
                                }
                                """.formatted(invoiceId)))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/v1/shop/invoices/" + invoiceId + "/complete-work")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk());

        String feedbackUrl = extractData(mockMvc.perform(post("/api/v1/shop/invoices/" + invoiceId + "/send-feedback-link")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andReturn()).get("feedbackUrl").asText();

        String feedbackToken = feedbackUrl.substring(feedbackUrl.lastIndexOf("/") + 1);

        // 1. Customer views public feedback page and submits rating
        mockMvc.perform(get("/api/v1/public/feedback/" + feedbackToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.eligible").value(true))
                .andExpect(jsonPath("$.data.alreadySubmitted").value(false));

        mockMvc.perform(post("/api/v1/public/feedback/" + feedbackToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "overallRating": 5,
                                  "serviceQuality": 5,
                                  "workQuality": 4,
                                  "timeliness": 5,
                                  "comments": "Clean finishing and timely delivery!"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.alreadySubmitted").value(true))
                .andExpect(jsonPath("$.data.submittedFeedback.overallRating").value(5));

        // 2. Duplicate submission blocked unless admin allows resubmission
        mockMvc.perform(post("/api/v1/public/feedback/" + feedbackToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "overallRating": 3,
                                  "serviceQuality": 3,
                                  "workQuality": 3,
                                  "timeliness": 3
                                }
                                """))
                .andExpect(status().isBadRequest());

        // 3. Shop Owner lists feedback & sees averages
        long feedbackId = extractData(mockMvc.perform(get("/api/v1/shop/feedback")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalFeedbackCount").value(1))
                .andExpect(jsonPath("$.data.averageOverall").value(5.0))
                .andReturn()).get("feedbacks").get(0).get("id").asLong();

        // Shop 2 cannot allow resubmission on Shop 1's feedback
        mockMvc.perform(post("/api/v1/shop/feedback/" + feedbackId + "/allow-resubmit")
                        .header("Authorization", "Bearer " + shop2Token))
                .andExpect(status().isNotFound());

        // Shop 1 allows resubmission -> customer updates rating
        mockMvc.perform(post("/api/v1/shop/feedback/" + feedbackId + "/allow-resubmit")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.resubmissionAllowed").value(true));

        mockMvc.perform(post("/api/v1/public/feedback/" + feedbackToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "overallRating": 5,
                                  "serviceQuality": 5,
                                  "workQuality": 5,
                                  "timeliness": 5,
                                  "comments": "Updated to 5 stars after follow-up check"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.submittedFeedback.workQuality").value(5));

        // 4. Customer History shows the feedback
        mockMvc.perform(get("/api/v1/shop/customers/" + customerId + "/history")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.feedbacks.length()").value(1));

        // 5. Business Reports & CSV Export
        mockMvc.perform(get("/api/v1/shop/reports/summary?period=MONTHLY")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalInvoices").value(1))
                .andExpect(jsonPath("$.data.fullyPaidInvoices").value(1))
                .andExpect(jsonPath("$.data.totalSales").value(25000.00))
                .andExpect(jsonPath("$.data.totalPaymentsReceived").value(25000.00))
                .andExpect(jsonPath("$.data.averageRating").value(5.0))
                .andExpect(jsonPath("$.data.customerReports.length()").value(1))
                .andExpect(jsonPath("$.data.salesTrend.length()").value(1));

        MvcResult csvRes = mockMvc.perform(get("/api/v1/shop/reports/export/csv?period=ALL")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andReturn();
        String csv = csvRes.getResponse().getContentAsString();
        assertThat(csv).contains("Anitha Devi").contains("25000.00");
    }

    private void createShop(String adminToken, String name, String mobile, String tempPass) throws Exception {
        mockMvc.perform(post("/api/v1/admin/shops")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "shopName": "%s",
                                  "ownerName": "Owner",
                                  "mobile": "%s",
                                  "address": "Address",
                                  "temporaryPassword": "%s"
                                }
                                """.formatted(name, mobile, tempPass)))
                .andExpect(status().isCreated());
    }

    private String loginAndChangeShopPassword(String mobile, String tempPass, String newPass) throws Exception {
        String tempToken = extractData(mockMvc.perform(post("/api/v1/auth/shop/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mobile\":\"%s\",\"password\":\"%s\"}".formatted(mobile, tempPass)))
                .andExpect(status().isOk())
                .andReturn()).get("token").asText();

        return extractData(mockMvc.perform(post("/api/v1/auth/shop/change-password")
                        .header("Authorization", "Bearer " + tempToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"%s\",\"newPassword\":\"%s\"}".formatted(tempPass, newPass)))
                .andExpect(status().isOk())
                .andReturn()).get("token").asText();
    }

    private JsonNode extractData(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("data");
    }
}
