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
class Phase2InvoiceIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void invoiceGenerationPdfSearchAndTenantIsolation() throws Exception {
        // 1. Login Super Admin and provision 2 shops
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
                                  "shopName": "Nissi Aluminium Works - Main",
                                  "ownerName": "Karun",
                                  "mobile": "9876500001",
                                  "address": "Vijayawada",
                                  "temporaryPassword": "TempPass@1"
                                }
                                """))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/v1/admin/shops")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "shopName": "Nissi Branch 2",
                                  "ownerName": "Ravi",
                                  "mobile": "9876500002",
                                  "address": "Guntur",
                                  "temporaryPassword": "TempPass@2"
                                }
                                """))
                .andExpect(status().isCreated());

        String shop1Token = loginAndChangeShopPassword("9876500001", "TempPass@1", "NewPass@111");
        String shop2Token = loginAndChangeShopPassword("9876500002", "TempPass@2", "NewPass@222");

        // 2. Register customer and create quotation
        long customerId = extractData(mockMvc.perform(post("/api/v1/shop/customers")
                        .header("Authorization", "Bearer " + shop1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Lakshmi Narayana",
                                  "mobile": "9000011111",
                                  "whatsappNumber": "9000011111",
                                  "address": "Patamata, Vijayawada",
                                  "siteName": "Sunrise Residency"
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

        // 3. Cannot generate invoice while quotation is still DRAFT
        mockMvc.perform(post("/api/v1/shop/invoices/from-quotation/" + quotationId)
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isBadRequest());

        // 4. Mark quotation ACCEPTED, then generate invoice
        mockMvc.perform(patch("/api/v1/shop/quotations/" + quotationId + "/status")
                        .header("Authorization", "Bearer " + shop1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"ACCEPTED\"}"))
                .andExpect(status().isOk());

        MvcResult invRes = mockMvc.perform(post("/api/v1/shop/invoices/from-quotation/" + quotationId)
                        .header("Authorization", "Bearer " + shop1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"invoiceDate\": \"2026-12-17\", \"dueDate\": \"2026-12-24\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.invoiceNumber").value("NAW-INV-001"))
                .andExpect(jsonPath("$.data.quotationNumber").value("NAW-QUO-001"))
                .andExpect(jsonPath("$.data.paymentStatus").value("UNPAID"))
                .andExpect(jsonPath("$.data.grandTotal").value(51120.00))
                .andExpect(jsonPath("$.data.remainingBalance").value(51120.00))
                .andExpect(jsonPath("$.data.items.length()").value(2))
                .andReturn();

        long invoiceId = extractData(invRes).get("id").asLong();

        // 5. Duplicate invoice generation for the same quotation is rejected
        mockMvc.perform(post("/api/v1/shop/invoices/from-quotation/" + quotationId)
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isBadRequest());

        // 6. Quotation detail links back to generated invoice
        mockMvc.perform(get("/api/v1/shop/quotations/" + quotationId)
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.invoiceId").value(invoiceId))
                .andExpect(jsonPath("$.data.invoiceNumber").value("NAW-INV-001"));

        // 7. Invoice PDF generates valid PDF bytes
        MvcResult pdfRes = mockMvc.perform(get("/api/v1/shop/invoices/" + invoiceId + "/pdf")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andReturn();

        byte[] pdfBytes = pdfRes.getResponse().getContentAsByteArray();
        assertThat(pdfBytes.length).isGreaterThan(1000);
        assertThat(new String(pdfBytes, 0, 4)).isEqualTo("%PDF");

        // 8. Invoice search by invoice number & customer name
        mockMvc.perform(get("/api/v1/shop/invoices?q=NAW-INV-001")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].customerName").value("Lakshmi Narayana"));

        // 9. WhatsApp share for invoice
        mockMvc.perform(post("/api/v1/shop/invoices/" + invoiceId + "/whatsapp-share")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.invoiceNumber").value("NAW-INV-001"))
                .andExpect(jsonPath("$.data.whatsappUrl").value(org.hamcrest.Matchers.startsWith("https://wa.me/919000011111")));

        // 10. Customer history & dashboards reflect the invoice
        mockMvc.perform(get("/api/v1/shop/customers/" + customerId + "/history")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalInvoices").value(1))
                .andExpect(jsonPath("$.data.totalInvoicedAmount").value(51120.00))
                .andExpect(jsonPath("$.data.totalPendingAmount").value(51120.00));

        mockMvc.perform(get("/api/v1/shop/dashboard?range=ALL")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalInvoices").value(1))
                .andExpect(jsonPath("$.data.totalPendingPayments").value(51120.00));

        mockMvc.perform(get("/api/v1/admin/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalInvoices").value(1));

        // 11. Tenant isolation: Shop 2 cannot access Shop 1 invoice
        mockMvc.perform(get("/api/v1/shop/invoices/" + invoiceId)
                        .header("Authorization", "Bearer " + shop2Token))
                .andExpect(status().isNotFound());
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
