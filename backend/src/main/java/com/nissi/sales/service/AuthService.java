package com.nissi.sales.service;

import com.nissi.sales.common.enums.Role;
import com.nissi.sales.common.exception.BusinessException;
import com.nissi.sales.common.exception.UnauthorizedException;
import com.nissi.sales.common.util.PhoneUtils;
import com.nissi.sales.dto.auth.AuthDtos.*;
import com.nissi.sales.entity.ShopOwner;
import com.nissi.sales.entity.SuperAdmin;
import com.nissi.sales.repository.ShopOwnerRepository;
import com.nissi.sales.repository.SuperAdminRepository;
import com.nissi.sales.security.JwtTokenProvider;
import com.nissi.sales.security.SecurityUtils;
import com.nissi.sales.security.UserPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
public class AuthService {

    private final SuperAdminRepository superAdminRepository;
    private final ShopOwnerRepository shopOwnerRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final AuditLogService auditLogService;

    public AuthService(SuperAdminRepository superAdminRepository,
                       ShopOwnerRepository shopOwnerRepository,
                       PasswordEncoder passwordEncoder,
                       JwtTokenProvider jwtTokenProvider,
                       AuditLogService auditLogService) {
        this.superAdminRepository = superAdminRepository;
        this.shopOwnerRepository = shopOwnerRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public AuthResponse loginAdmin(AdminLoginRequest req) {
        String id = req.identifier().trim();
        SuperAdmin admin = superAdminRepository.findByEmailIgnoreCase(id)
                .or(() -> superAdminRepository.findByMobile(PhoneUtils.normalizeIndianMobile(id)))
                .orElseThrow(() -> new UnauthorizedException("Invalid Super Admin credentials"));

        if (!admin.isActive()) {
            throw new UnauthorizedException("Super Admin account is inactive");
        }
        if (!passwordEncoder.matches(req.password(), admin.getPasswordHash())) {
            throw new UnauthorizedException("Invalid Super Admin credentials");
        }

        admin.setLastLoginAt(Instant.now());
        superAdminRepository.save(admin);

        UserPrincipal principal = new UserPrincipal(
                admin.getId(), null, Role.SUPER_ADMIN,
                admin.getEmail(), admin.getName(), admin.getPasswordHash(),
                true, false
        );
        String token = jwtTokenProvider.generateToken(principal);
        auditLogService.log(null, Role.SUPER_ADMIN, admin.getId(), "ADMIN_LOGIN", "SuperAdmin", admin.getId(), null);

        return new AuthResponse(token, Role.SUPER_ADMIN, admin.getId(), null,
                "Nissi Super Admin Portal", admin.getName(), admin.getEmail(), false);
    }

    @Transactional
    public AuthResponse loginShopOwner(ShopLoginRequest req) {
        String normalizedMobile = PhoneUtils.normalizeIndianMobile(req.mobile());
        ShopOwner owner = shopOwnerRepository.findByMobile(normalizedMobile)
                .orElseThrow(() -> new UnauthorizedException("Invalid mobile number or password"));

        if (!owner.isActive() || !owner.getShop().isActive()) {
            throw new UnauthorizedException("Your shop account is deactivated. Please contact Super Admin.");
        }
        if (!passwordEncoder.matches(req.password(), owner.getPasswordHash())) {
            throw new UnauthorizedException("Invalid mobile number or password");
        }

        owner.setLastLoginAt(Instant.now());
        shopOwnerRepository.save(owner);

        UserPrincipal principal = new UserPrincipal(
                owner.getId(), owner.getShop().getId(), Role.SHOP_OWNER,
                owner.getMobile(), owner.getFullName(), owner.getPasswordHash(),
                true, owner.isMustChangePassword()
        );
        String token = jwtTokenProvider.generateToken(principal);
        auditLogService.log(owner.getShop().getId(), Role.SHOP_OWNER, owner.getId(),
                "SHOP_LOGIN", "ShopOwner", owner.getId(), null);

        return new AuthResponse(token, Role.SHOP_OWNER, owner.getId(), owner.getShop().getId(),
                owner.getShop().getShopName(), owner.getFullName(), owner.getMobile(), owner.isMustChangePassword());
    }

    @Transactional
    public AuthResponse changeShopOwnerPassword(ChangePasswordRequest req) {
        UserPrincipal principal = SecurityUtils.currentUser();
        if (principal.getRole() != Role.SHOP_OWNER) {
            throw new BusinessException("Only shop owners can use this endpoint");
        }

        ShopOwner owner = shopOwnerRepository.findById(principal.getUserId())
                .orElseThrow(() -> new UnauthorizedException("Shop owner account not found"));

        if (!passwordEncoder.matches(req.currentPassword(), owner.getPasswordHash())) {
            throw new BusinessException("Current password is incorrect");
        }
        if (req.currentPassword().equals(req.newPassword())) {
            throw new BusinessException("New password must be different from the current password");
        }

        owner.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        owner.setMustChangePassword(false);
        shopOwnerRepository.save(owner);

        UserPrincipal updatedPrincipal = new UserPrincipal(
                owner.getId(), owner.getShop().getId(), Role.SHOP_OWNER,
                owner.getMobile(), owner.getFullName(), owner.getPasswordHash(),
                true, false
        );
        String newToken = jwtTokenProvider.generateToken(updatedPrincipal);
        auditLogService.log(owner.getShop().getId(), Role.SHOP_OWNER, owner.getId(),
                "PASSWORD_CHANGED", "ShopOwner", owner.getId(), null);

        return new AuthResponse(newToken, Role.SHOP_OWNER, owner.getId(), owner.getShop().getId(),
                owner.getShop().getShopName(), owner.getFullName(), owner.getMobile(), false);
    }

    public String requestForgotPassword(ForgotPasswordRequest req) {
        String normalizedMobile = PhoneUtils.normalizeIndianMobile(req.mobile());
        shopOwnerRepository.findByMobile(normalizedMobile).ifPresent(owner ->
                auditLogService.log(owner.getShop().getId(), Role.SHOP_OWNER, owner.getId(),
                        "FORGOT_PASSWORD_REQUESTED", "ShopOwner", owner.getId(),
                        "{\"mobile\":\"" + normalizedMobile + "\"}")
        );
        return "Password reset request recorded. Please contact the Super Admin to reset your temporary password.";
    }

    @Transactional(readOnly = true)
    public UserProfileResponse currentProfile() {
        UserPrincipal principal = SecurityUtils.currentUser();
        if (principal.getRole() == Role.SUPER_ADMIN) {
            return new UserProfileResponse(principal.getUserId(), Role.SUPER_ADMIN, null,
                    "Nissi Super Admin Portal", principal.getFullName(), principal.getIdentifier(), false);
        }
        ShopOwner owner = shopOwnerRepository.findById(principal.getUserId())
                .orElseThrow(() -> new UnauthorizedException("Account not found"));
        return new UserProfileResponse(owner.getId(), Role.SHOP_OWNER, owner.getShop().getId(),
                owner.getShop().getShopName(), owner.getFullName(), owner.getMobile(), owner.isMustChangePassword());
    }
}
