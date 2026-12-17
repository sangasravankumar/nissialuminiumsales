package com.nissi.sales.dto.admin;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class AdminDtos {

    private AdminDtos() {}

    public record CreateShopRequest(
            @NotBlank(message = "Shop name is required")
            @Size(max = 160)
            String shopName,

            @Size(max = 160)
            String tagline,

            @NotBlank(message = "Owner name is required")
            @Size(max = 120)
            String ownerName,

            @NotBlank(message = "Mobile number is required")
            @Pattern(regexp = "^(\\+91)?[6-9]\\d{9}$", message = "Enter a valid 10-digit Indian mobile number")
            String mobile,

            @Email(message = "Invalid email format")
            @Size(max = 150)
            String email,

            @NotBlank(message = "Shop address is required")
            String address,

            @Size(max = 20)
            String quotationPrefix,

            @NotBlank(message = "Temporary password is required")
            @Size(min = 6, max = 100, message = "Temporary password must be at least 6 characters")
            String temporaryPassword
    ) {}

    public record UpdateShopStatusRequest(
            boolean active
    ) {}

    public record ResetShopOwnerPasswordRequest(
            @NotBlank(message = "Temporary password is required")
            @Size(min = 6, max = 100, message = "Temporary password must be at least 6 characters")
            String temporaryPassword
    ) {}

    public record ShopSummaryResponse(
            Long id,
            String shopCode,
            String shopName,
            String tagline,
            String ownerName,
            String mobile,
            String email,
            String address,
            String quotationPrefix,
            boolean active,
            boolean mustChangePassword,
            long totalQuotations,
            BigDecimal acceptedSales,
            Instant lastLoginAt,
            Instant createdAt
    ) {}

    public record AdminDashboardResponse(
            long totalShops,
            long activeShops,
            long inactiveShops,
            long totalQuotations,
            long totalInvoices,
            BigDecimal overallBusinessSales,
            List<ShopSummaryResponse> shops
    ) {}
}
