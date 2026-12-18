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
class Phase1IntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullPhase1MvpFlowAndTenantIsolation() throws Exception {
        // 1. Super Admin Login
        MvcResult adminLoginRes = mockMvc.perform(post("/api/v1/auth/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "identifier": "admin@nissialuminium.com",
                                  "password": "Admin@12345"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("SUPER_ADMIN"))
                .andReturn();

        String adminToken = extractData(adminLoginRes).get("token").asText();

        // 2. Super Admin creates Shop 1 & Shop 2
        MvcResult shop1Res = mockMvc.perform(post("/api/v1/admin/shops")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "shopName": "Nissi Aluminium Works - Main",
                                  "tagline": "Sales & Services",
                                  "ownerName": "Karun Kumar",
                                  "mobile": "9876543210",
                                  "email": "main@nissialuminium.com",
                                  "address": "MG Road, Vijayawada",
                                  "quotationPrefix": "NAW-QUO",
                                  "temporaryPassword": "TempPass@1"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.shopName").value("Nissi Aluminium Works - Main"))
                .andReturn();
        long shop1Id = extractData(shop1Res).get("id").asLong();

        mockMvc.perform(post("/api/v1/admin/shops")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "shopName": "Nissi Aluminium Works - Branch 2",
                                  "ownerName": "Ramesh",
                                  "mobile": "9876543211",
                                  "address": "Guntur Road",
                                  "temporaryPassword": "TempPass@2"
                                }
                                """))
                .andExpect(status().isCreated());

        // 3. Shop 1 Owner logs in with temp password -> forced password change
        MvcResult shopLoginRes = mockMvc.perform(post("/api/v1/auth/shop/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "mobile": "9876543210",
                                  "password": "TempPass@1"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.mustChangePassword").value(true))
                .andReturn();

        String tempShopToken = extractData(shopLoginRes).get("token").asText();

        // Dashboard blocked until password changed
        mockMvc.perform(get("/api/v1/shop/dashboard")
                        .header("Authorization", "Bearer " + tempShopToken))
                .andExpect(status().isForbidden());

        // Admin login must succeed even if a stale temp shop token is attached
        mockMvc.perform(post("/api/v1/auth/admin/login")
                        .header("Authorization", "Bearer " + tempShopToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "identifier": "admin@nissialuminium.com",
                                  "password": "Admin@12345"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("SUPER_ADMIN"));

        // Change password
        MvcResult changedRes = mockMvc.perform(post("/api/v1/auth/shop/change-password")
                        .header("Authorization", "Bearer " + tempShopToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "TempPass@1",
                                  "newPassword": "NewShopPass@123"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.mustChangePassword").value(false))
                .andReturn();

        String shop1Token = extractData(changedRes).get("token").asText();

        // 4. Register Customer in Shop 1
        MvcResult custRes = mockMvc.perform(post("/api/v1/shop/customers")
                        .header("Authorization", "Bearer " + shop1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Srinivas Rao",
                                  "mobile": "9123456789",
                                  "whatsappNumber": "9123456789",
                                  "address": "Benz Circle, Vijayawada",
                                  "siteName": "Green Villa Apartments",
                                  "notes": "Requires powder coated finish"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();

        long customerId = extractData(custRes).get("id").asLong();

        // Global search by name and mobile
        mockMvc.perform(get("/api/v1/shop/customers?q=Srinivas")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].mobile").value("9123456789"));

        // 5. Create Quotation using Cash Bill example (57x190 -> 10800 override, 7x4 + 12x7 = 112 SFT @ 360 = 40320 => Total 51120)
        MvcResult quoRes = mockMvc.perform(post("/api/v1/shop/quotations")
                        .header("Authorization", "Bearer " + shop1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "customerId": %d,
                                  "quotationDate": "2026-12-17",
                                  "validUntil": "2026-12-31",
                                  "discountAmount": 0,
                                  "additionalCharges": 0,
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
                                      "manualOverride": false,
                                      "measurements": [
                                        { "label": "Hall", "width": 7, "height": 4, "pieces": 1 },
                                        { "label": "Balcony", "width": 12, "height": 7, "pieces": 1 }
                                      ]
                                    }
                                  ]
                                }
                                """.formatted(customerId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.quotationNumber").value("NAW-QUO-001"))
                .andExpect(jsonPath("$.data.grandTotal").value(51120.00))
                .andExpect(jsonPath("$.data.items[1].totalQuantity").value(112.00))
                .andExpect(jsonPath("$.data.items[1].finalAmount").value(40320.00))
                .andReturn();

        JsonNode quoData = extractData(quoRes);
        long quotationId = quoData.get("id").asLong();
        String publicUrl = quoData.get("publicReviewUrl").asText();
        String publicToken = publicUrl.substring(publicUrl.lastIndexOf("/") + 1);

        // 6. PDF generation returns valid PDF bytes
        MvcResult pdfRes = mockMvc.perform(get("/api/v1/shop/quotations/" + quotationId + "/pdf")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andReturn();

        byte[] pdfBytes = pdfRes.getResponse().getContentAsByteArray();
        assertThat(pdfBytes.length).isGreaterThan(1000);
        assertThat(new String(pdfBytes, 0, 4)).isEqualTo("%PDF");

        // 7. WhatsApp Share transitions DRAFT -> SENT and builds wa.me link
        mockMvc.perform(post("/api/v1/shop/quotations/" + quotationId + "/whatsapp-share")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.recipientNumber").value("919123456789"))
                .andExpect(jsonPath("$.data.whatsappUrl").value(org.hamcrest.Matchers.startsWith("https://wa.me/919123456789")));

        // 8. Public Customer views and Accepts quotation
        mockMvc.perform(get("/api/v1/public/quotations/" + publicToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.quotationNumber").value("NAW-QUO-001"));

        mockMvc.perform(post("/api/v1/public/quotations/" + publicToken + "/respond")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accept\": true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ACCEPTED"));

        // Accepted quotation cannot be edited
        mockMvc.perform(patch("/api/v1/shop/quotations/" + quotationId + "/status")
                        .header("Authorization", "Bearer " + shop1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"REJECTED\", \"rejectionReason\": \"Too late\"}"))
                .andExpect(status().isBadRequest());

        // 9. Tenant Isolation: Shop 2 Owner cannot access Shop 1 customer or quotation
        MvcResult shop2Login = mockMvc.perform(post("/api/v1/auth/shop/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mobile\": \"9876543211\", \"password\": \"TempPass@2\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String shop2TempToken = extractData(shop2Login).get("token").asText();
        MvcResult shop2Changed = mockMvc.perform(post("/api/v1/auth/shop/change-password")
                        .header("Authorization", "Bearer " + shop2TempToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\": \"TempPass@2\", \"newPassword\": \"Shop2Pass@123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String shop2Token = extractData(shop2Changed).get("token").asText();

        mockMvc.perform(get("/api/v1/shop/quotations/" + quotationId)
                        .header("Authorization", "Bearer " + shop2Token))
                .andExpect(status().isNotFound());

        // 10. Super Admin Dashboard reflects shops, quotations, and accepted sales
        mockMvc.perform(get("/api/v1/admin/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalShops").value(2))
                .andExpect(jsonPath("$.data.totalQuotations").value(1))
                .andExpect(jsonPath("$.data.overallBusinessSales").value(51120.00));

        // 11. Shop 1 Dashboard shows accepted quotation sales
        mockMvc.perform(get("/api/v1/shop/dashboard?range=ALL")
                        .header("Authorization", "Bearer " + shop1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalCustomers").value(1))
                .andExpect(jsonPath("$.data.acceptedQuotations").value(1))
                .andExpect(jsonPath("$.data.totalSales").value(51120.00));

        // Deactivate shop 1 check
        mockMvc.perform(patch("/api/v1/admin/shops/" + shop1Id + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\": false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.active").value(false));
    }

    private JsonNode extractData(MvcResult result) throws Exception {
        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        return root.get("data");
    }
}
