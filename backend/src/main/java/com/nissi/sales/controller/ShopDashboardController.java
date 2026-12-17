package com.nissi.sales.controller;

import com.nissi.sales.common.dto.ApiResponse;
import com.nissi.sales.dto.dashboard.ShopDashboardResponse;
import com.nissi.sales.service.ShopDashboardService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/shop/dashboard")
public class ShopDashboardController {

    private final ShopDashboardService shopDashboardService;

    public ShopDashboardController(ShopDashboardService shopDashboardService) {
        this.shopDashboardService = shopDashboardService;
    }

    @GetMapping
    public ApiResponse<ShopDashboardResponse> getDashboard(
            @RequestParam(defaultValue = "MONTH") String range,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate) {
        return ApiResponse.ok(shopDashboardService.getDashboard(range, fromDate, toDate));
    }
}
