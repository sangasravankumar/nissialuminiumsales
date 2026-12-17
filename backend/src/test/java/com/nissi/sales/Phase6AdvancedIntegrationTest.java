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

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class Phase6AdvancedIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void excelExportGlobalSearchSettingsAuditLogsAndBackupSnapshot() throws Exception {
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
                                  "shopName": "Nissi Phase6 Main",
                                  "ownerName": "Karun",
                                  "mobile": "9876900001",
                                  "address": "Vijayawada",
                                  "temporaryPassword": "TempPass@1"
                                }
                                """))
                .andExpect(status().isCreated());

        String tempToken = extractData(mockMvc.perform(post("/api/v1/auth/shop/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mobile\":\"9876900001\",\"password\":\"TempPass@1\"}"))
                .andExpect(status().isOk())
                .andReturn()).get("token").asText();

        String shopToken = extractData(mockMvc.perform(post("/api/v1/auth/shop/change-password")
                        .header("Authorization", "Bearer " + tempToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"TempPass@1\",\"newPassword\":\"Phase6Pass@123\"}"))
                .andExpect(status().isOk())
                .andReturn()).get("token").asText();

        // Create Customer -> Quotation -> Accept -> Invoice -> Payment
        long customerId = extractData(mockMvc.perform(post("/api/v1/shop/customers")
                        .header("Authorization", "Bearer " + shopToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Madhav Builders",
                                  "mobile": "9555511111",
                                  "whatsappNumber": "9555511111",
                                  "siteName": "Emerald Plaza"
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
                                      "description": "Aluminium Door",
                                      "unit": "SFT",
                                      "rate": 450,
                                      "measurements": [{ "width": 8, "height": 4, "pieces": 1 }]
                                    }
                                  ]
                                }
                                """.formatted(customerId)))
                .andExpect(status().isCreated())
                .andReturn()).get("id").asLong();

        mockMvc.perform(patch("/api/v1/shop/quotations/" + quotationId + "/status")
                        .header("Authorization", "Bearer " + shopToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"ACCEPTED\"}"))
                .andExpect(status().isOk());

        long invoiceId = extractData(mockMvc.perform(post("/api/v1/shop/invoices/from-quotation/" + quotationId)
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isCreated())
                .andReturn()).get("id").asLong();

        mockMvc.perform(post("/api/v1/shop/payments")
                        .header("Authorization", "Bearer " + shopToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "invoiceId": %d,
                                  "paymentDate": "2026-12-17",
                                  "paymentType": "ADVANCE",
                                  "paymentMode": "UPI",
                                  "amount": 5000,
                                  "referenceNumber": "UTR-P6-1"
                                }
                                """.formatted(invoiceId)))
                .andExpect(status().isCreated());

        // 1. Excel (.xlsx) Export verification
        MvcResult xlsxRes = mockMvc.perform(get("/api/v1/shop/reports/export/excel?period=ALL")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andReturn();

        byte[] xlsxBytes = xlsxRes.getResponse().getContentAsByteArray();
        try (XSSFWorkbook wb = new XSSFWorkbook(new ByteArrayInputStream(xlsxBytes))) {
            assertThat(wb.getNumberOfSheets()).isEqualTo(5);
            assertThat(wb.getSheet("Customer Sales").getRow(1).getCell(0).getStringCellValue())
                    .isEqualTo("Madhav Builders");
            assertThat(wb.getSheet("Invoices").getRow(1).getCell(0).getStringCellValue())
                    .isEqualTo("NAW-INV-001");
        }

        // 2. Global Search across Customers, Quotations, Invoices, Payments
        mockMvc.perform(get("/api/v1/shop/search?q=Madhav")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.customers.length()").value(1))
                .andExpect(jsonPath("$.data.quotations.length()").value(1))
                .andExpect(jsonPath("$.data.invoices.length()").value(1))
                .andExpect(jsonPath("$.data.payments.length()").value(1));

        // 2b. Server-side Paged Endpoints
        mockMvc.perform(get("/api/v1/shop/customers/paged?q=Madhav&page=0&size=5")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items.length()").value(1))
                .andExpect(jsonPath("$.data.items[0].quotationCount").value(1))
                .andExpect(jsonPath("$.data.totalElements").value(1));

        mockMvc.perform(get("/api/v1/shop/quotations/paged?q=Madhav&page=0&size=5")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items.length()").value(1))
                .andExpect(jsonPath("$.data.totalElements").value(1));

        mockMvc.perform(get("/api/v1/shop/invoices/paged?q=Madhav&page=0&size=5")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items.length()").value(1))
                .andExpect(jsonPath("$.data.totalElements").value(1));

        mockMvc.perform(get("/api/v1/shop/payments/paged?q=Madhav&page=0&size=5")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items.length()").value(1))
                .andExpect(jsonPath("$.data.totalElements").value(1));

        // 3. Shop Settings get & update
        mockMvc.perform(put("/api/v1/shop/settings")
                        .header("Authorization", "Bearer " + shopToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "shopName": "Nissi Aluminium Works - Updated",
                                  "tagline": "Premium Aluminium & Glass",
                                  "email": "contact@nissi.in",
                                  "address": "MG Road, Vijayawada",
                                  "quotationPrefix": "NAW-Q",
                                  "invoicePrefix": "NAW-I",
                                  "receiptPrefix": "NAW-R",
                                  "autoSendWhatsapp": true
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.shopName").value("Nissi Aluminium Works - Updated"))
                .andExpect(jsonPath("$.data.quotationPrefix").value("NAW-Q"))
                .andExpect(jsonPath("$.data.autoSendWhatsapp").value(true));

        // 4. Audit Logs for Shop Owner & Super Admin
        mockMvc.perform(get("/api/v1/shop/audit-logs")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(org.hamcrest.Matchers.greaterThanOrEqualTo(5)));

        mockMvc.perform(get("/api/v1/admin/audit-logs")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(org.hamcrest.Matchers.greaterThanOrEqualTo(6)));

        // 5. Backup JSON snapshot export
        MvcResult backupRes = mockMvc.perform(get("/api/v1/shop/backup/export")
                        .header("Authorization", "Bearer " + shopToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode backupJson = objectMapper.readTree(backupRes.getResponse().getContentAsString());
        assertThat(backupJson.get("schemaVersion").asText()).isEqualTo("phase6-v1");
        assertThat(backupJson.get("customers").size()).isEqualTo(1);
        assertThat(backupJson.get("invoices").size()).isEqualTo(1);
        assertThat(backupJson.get("payments").size()).isEqualTo(1);
    }

    private JsonNode extractData(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("data");
    }
}
