package com.nissi.sales.controller;

import com.nissi.sales.common.dto.ApiResponse;
import com.nissi.sales.dto.admin.AdminDtos.*;
import com.nissi.sales.dto.advanced.AdvancedDtos.AuditLogResponse;
import com.nissi.sales.service.AdminShopService;
import com.nissi.sales.service.ShopOperationsService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin")
public class SuperAdminController {

    private final AdminShopService adminShopService;
    private final ShopOperationsService shopOperationsService;

    public SuperAdminController(AdminShopService adminShopService,
                                ShopOperationsService shopOperationsService) {
        this.adminShopService = adminShopService;
        this.shopOperationsService = shopOperationsService;
    }

    @GetMapping("/dashboard")
    public ApiResponse<AdminDashboardResponse> dashboard() {
        return ApiResponse.ok(adminShopService.getDashboard());
    }

    @GetMapping("/shops")
    public ApiResponse<List<ShopSummaryResponse>> listShops() {
        return ApiResponse.ok(adminShopService.listShops());
    }

    @PostMapping("/shops")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ShopSummaryResponse> createShop(@Valid @RequestBody CreateShopRequest request) {
        return ApiResponse.ok("Shop and Shop Owner account created", adminShopService.createShopWithOwner(request));
    }

    @PatchMapping("/shops/{shopId}/status")
    public ApiResponse<ShopSummaryResponse> updateStatus(
            @PathVariable Long shopId,
            @RequestBody UpdateShopStatusRequest request) {
        return ApiResponse.ok(
                request.active() ? "Shop activated" : "Shop deactivated",
                adminShopService.updateShopStatus(shopId, request.active())
        );
    }

    @PostMapping("/shops/{shopId}/reset-password")
    public ApiResponse<ShopSummaryResponse> resetOwnerPassword(
            @PathVariable Long shopId,
            @Valid @RequestBody ResetShopOwnerPasswordRequest request) {
        return ApiResponse.ok(
                "Temporary password updated; owner must change password on next login",
                adminShopService.resetOwnerPassword(shopId, request.temporaryPassword())
        );
    }

    @GetMapping("/audit-logs")
    public ApiResponse<List<AuditLogResponse>> auditLogs(
            @RequestParam(required = false) Long shopId,
            @RequestParam(required = false) String action) {
        return ApiResponse.ok(shopOperationsService.listAdminAuditLogs(shopId, action));
    }
}
