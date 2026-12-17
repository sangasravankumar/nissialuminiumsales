package com.nissi.sales.controller;

import com.nissi.sales.common.dto.ApiResponse;
import com.nissi.sales.dto.auth.AuthDtos.*;
import com.nissi.sales.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/admin/login")
    public ApiResponse<AuthResponse> loginAdmin(@Valid @RequestBody AdminLoginRequest request) {
        return ApiResponse.ok("Login successful", authService.loginAdmin(request));
    }

    @PostMapping("/shop/login")
    public ApiResponse<AuthResponse> loginShopOwner(@Valid @RequestBody ShopLoginRequest request) {
        return ApiResponse.ok("Login successful", authService.loginShopOwner(request));
    }

    @PostMapping("/shop/change-password")
    public ApiResponse<AuthResponse> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        return ApiResponse.ok("Password updated successfully", authService.changeShopOwnerPassword(request));
    }

    @PostMapping("/shop/forgot-password")
    public ApiResponse<Void> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        return ApiResponse.okMessage(authService.requestForgotPassword(request));
    }

    @GetMapping("/me")
    public ApiResponse<UserProfileResponse> me() {
        return ApiResponse.ok(authService.currentProfile());
    }
}
