package com.nissi.sales.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nissi.sales.common.dto.ApiResponse;
import com.nissi.sales.dto.advanced.AdvancedDtos.*;
import com.nissi.sales.service.ShopOperationsService;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/shop")
public class ShopOperationsController {

    private final ShopOperationsService shopOperationsService;
    private final ObjectMapper objectMapper;

    public ShopOperationsController(ShopOperationsService shopOperationsService,
                                    ObjectMapper objectMapper) {
        this.shopOperationsService = shopOperationsService;
        this.objectMapper = objectMapper;
    }

    @GetMapping("/settings")
    public ApiResponse<ShopSettingsResponse> getSettings() {
        return ApiResponse.ok(shopOperationsService.getShopSettings());
    }

    @PutMapping("/settings")
    public ApiResponse<ShopSettingsResponse> updateSettings(@Valid @RequestBody UpdateShopSettingsRequest request) {
        return ApiResponse.ok("Shop settings updated", shopOperationsService.updateShopSettings(request));
    }

    @GetMapping("/audit-logs")
    public ApiResponse<List<AuditLogResponse>> auditLogs(@RequestParam(required = false) String action) {
        return ApiResponse.ok(shopOperationsService.listShopAuditLogs(action));
    }

    @GetMapping("/search")
    public ApiResponse<GlobalSearchResponse> globalSearch(@RequestParam(defaultValue = "") String q) {
        return ApiResponse.ok(shopOperationsService.globalSearch(q));
    }

    @GetMapping("/backup/export")
    public ResponseEntity<byte[]> exportBackup() throws Exception {
        Map<String, Object> snapshot = shopOperationsService.exportShopBackupSnapshot();
        byte[] jsonBytes = objectMapper.writerWithDefaultPrettyPrinter()
                .writeValueAsString(snapshot)
                .getBytes(StandardCharsets.UTF_8);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setContentDisposition(ContentDisposition.attachment()
                .filename("nissi-shop-backup.json")
                .build());
        return new ResponseEntity<>(jsonBytes, headers, HttpStatus.OK);
    }
}
