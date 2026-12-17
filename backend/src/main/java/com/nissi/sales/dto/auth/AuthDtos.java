package com.nissi.sales.dto.auth;

import com.nissi.sales.common.enums.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {}

    public record AdminLoginRequest(
            @NotBlank(message = "Email or mobile is required") String identifier,
            @NotBlank(message = "Password is required") String password
    ) {}

    public record ShopLoginRequest(
            @NotBlank(message = "Mobile number is required") String mobile,
            @NotBlank(message = "Password is required") String password
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required") String currentPassword,
            @NotBlank(message = "New password is required")
            @Size(min = 6, max = 100, message = "New password must be between 6 and 100 characters")
            String newPassword
    ) {}

    public record ForgotPasswordRequest(
            @NotBlank(message = "Mobile number is required") String mobile
    ) {}

    public record AuthResponse(
            String token,
            Role role,
            Long userId,
            Long shopId,
            String shopName,
            String fullName,
            String identifier,
            boolean mustChangePassword
    ) {}

    public record UserProfileResponse(
            Long userId,
            Role role,
            Long shopId,
            String shopName,
            String fullName,
            String identifier,
            boolean mustChangePassword
    ) {}
}
