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
class Phase3PaymentIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void advancePartialFinalPaymentsReceiptsAndOutstanding() throws Exception {
        // 1. Setup 2 shops
        String adminToken = extractData(mockMvc.perform(post("/api/v1/auth/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"admin@nissialuminium.com\",\"password\":\"Admin@12345\"}"))
                .andExpect(status().isOk())
                .andReturn()).get("token").asText();

        createShop(adminToken, "Nissi Main", "9876600001", "TempPass@1");
        createShop(adminToken, "Nissi Branch 2", "9876600002", "TempPass@2");

        String shop1Token = loginAndChangeShopPassword("9876600001", "TempPass@1", "Shop1Pass@123");
        String shop2Token = loginAndChangeShopPassword("9876600002", "TempPass@2", "Shop2Pass@123");

        // 2. Customer + Accepted Quotation + Invoice (₹51,120)
        long customerId = extractData(mockMvc.perform(post("/api/v1/shop/customers")
                        .header("Authorization", "Bearer " + shop1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Venkatesh Babu",
                                  "mobile": "9888811111",
                                  "whatsappNumber": "9888811111",
                                  "siteName": "Lakeview Villas"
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
                                        { "width": 7, "height": 4, "pieces": 1 },
                                        { "width": 12, "height": 7, "pieces": 1 }
                                      ]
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

        // 3. Payment 1: Advance ₹20,000 (UPI)
        MvcResult pay1Res = mockMvc.perform(post("/api/v1/shop/payments")
                        .header("Authorization", "Bearer " + shop1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "invoiceId": %d,
                                  "paymentDate": "2026-12-17",
                                  "paymentType": "ADVANCE",
                                  "paymentMode": "UPI",
                                  "amount": 20000,
                                  "referenceNumber": "UTR-1001",
                                  "notes": "Initial booking advance"
                                }
                                """.formatted(invoiceId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.paymentNumber").value("PAY-001"))
                .andExpect(jsonPath("$.data.receiptNumber").value("NAW-RCP-001"))
                .andExpect(jsonPath("$.data.invoiceAmountReceived").value(20000.00))
                .andExpect(jsonPath("$.data.invoiceRemainingBalance").value(31120.00))
                .andExpect(jsonPath("$.data.invoicePaymentStatus").value("PARTIALLY_PAID"))
                .andReturn();

        long payment1Id = extractData(pay1Res).get("id").asLong();

        // Duplicate transaction reference check
        mockMvc.perform(post("/api/v1/shop/payments")
                        .header("Authorization", "Bearer " + shop1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "invoiceId": %d,
                                  "paymentDate": "2026-12-17",
                                  "paymentType": "PARTIAL",
                                  "paymentMode": "UPI",
                                  "amount": 5000,
                                  "referenceNumber": "UTR-1001"
                                }
                                """.formatted(invoiceId)))
                .andExpect(status().isBadRequest());

        // Overpayment prevention check (> ₹31,120)
        mockMvc.perform(post("/api/v1/shop/payments")
                        .header("Authorization", "Bearer " + shop1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "invoiceId": %d,
                                  "paymentDate": "2026-12-17",
                                  "paymentType": "PARTIAL",
                                  "paymentMode": "CASH",
                                  "amount": 35000
                                }
                                """.formatted(invoiceId)))
                .andExpect(status().isBadRequest());

        // 4. Payment 2: Partial ₹15,000 (CASH) -> Received 35,000, Remaining 16,120
        mockMvc.perform(post("/api/v1/shop/payments")
                        .header("Authorization", "Bearer " + shop1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "invoiceId": %d,
                                  "paymentDate": "2026-12-18",
                                  "paymentType": "PARTIAL",
                                  "paymentMode": "CASH",
                                  "amount": 15000
                                }
                                """.formatted(invoiceId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.invoiceAmountReceived").value(35000.00))
                .andExpect(jsonPath("$.data.invoiceRemainingBalance").value(16120.00))
                .andExpect(jsonPath("$.data.invoicePaymentStatus").value("PARTIALLY_PAID"));

        // Outstanding summary reflects ₹16,120 pending before final payment
        mockMvc.perform(get("/api/v1/shop/payments/outstanding")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalPendingInvoices").value(1))
                .andExpect(jsonPath("$.data.totalOutstandingAmount").value(16120.00));

        // 5. Payment 3: Final ₹16,120 (BANK_TRANSFER) -> Received 51,120, Remaining 0, FULLY_PAID
        long finalPaymentId = extractData(mockMvc.perform(post("/api/v1/shop/payments")
                        .header("Authorization", "Bearer " + shop1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "invoiceId": %d,
                                  "paymentDate": "2026-12-19",
                                  "paymentType": "FINAL",
                                  "paymentMode": "BANK_TRANSFER",
                                  "amount": 16120,
                                  "referenceNumber": "NEFT-9001"
                                }
                                """.formatted(invoiceId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.invoiceAmountReceived").value(51120.00))
                .andExpect(jsonPath("$.data.invoiceRemainingBalance").value(0.00))
                .andExpect(jsonPath("$.data.invoicePaymentStatus").value("FULLY_PAID"))
                .andReturn()).get("id").asLong();

        // Further payment on FULLY_PAID invoice is rejected
        mockMvc.perform(post("/api/v1/shop/payments")
                        .header("Authorization", "Bearer " + shop1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "invoiceId": %d,
                                  "paymentDate": "2026-12-20",
                                  "paymentType": "FINAL",
                                  "paymentMode": "CASH",
                                  "amount": 100
                                }
                                """.formatted(invoiceId)))
                .andExpect(status().isBadRequest());

        // 6. Receipt PDF generates valid PDF bytes
        MvcResult pdfRes = mockMvc.perform(get("/api/v1/shop/payments/" + payment1Id + "/receipt-pdf")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andReturn();
        byte[] pdfBytes = pdfRes.getResponse().getContentAsByteArray();
        assertThat(pdfBytes.length).isGreaterThan(1000);
        assertThat(new String(pdfBytes, 0, 4)).isEqualTo("%PDF");

        // 7. WhatsApp final settlement notification
        mockMvc.perform(post("/api/v1/shop/payments/" + finalPaymentId + "/whatsapp-share")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.finalSettlement").value(true))
                .andExpect(jsonPath("$.data.whatsappUrl").value(org.hamcrest.Matchers.startsWith("https://wa.me/919888811111")));

        // 8. Outstanding is now 0, dashboard & customer history reflect all 3 payments
        mockMvc.perform(get("/api/v1/shop/payments/outstanding")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalPendingInvoices").value(0))
                .andExpect(jsonPath("$.data.totalOutstandingAmount").value(0));

        mockMvc.perform(get("/api/v1/shop/dashboard?range=ALL")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalAmountReceived").value(51120.00))
                .andExpect(jsonPath("$.data.totalAdvancePayments").value(20000.00))
                .andExpect(jsonPath("$.data.totalPendingPayments").value(0.00))
                .andExpect(jsonPath("$.data.fullyPaidInvoices").value(1));

        mockMvc.perform(get("/api/v1/shop/customers/" + customerId + "/history")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalAdvancePayments").value(20000.00))
                .andExpect(jsonPath("$.data.totalAmountReceived").value(51120.00))
                .andExpect(jsonPath("$.data.payments.length()").value(3));

        // 9. Tenant isolation: Shop 2 cannot access Shop 1 payment receipt or invoice payments
        mockMvc.perform(get("/api/v1/shop/payments/" + payment1Id + "/receipt-pdf")
                        .header("Authorization", "Bearer " + shop2Token))
                .andExpect(status().isNotFound());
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
