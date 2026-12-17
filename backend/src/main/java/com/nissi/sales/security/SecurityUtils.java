package com.nissi.sales.security;

import com.nissi.sales.common.exception.UnauthorizedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class SecurityUtils {

    private SecurityUtils() {}

    public static UserPrincipal currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal principal)) {
            throw new UnauthorizedException("Authentication required");
        }
        return principal;
    }

    public static Long requireShopId() {
        UserPrincipal principal = currentUser();
        if (principal.getShopId() == null) {
            throw new UnauthorizedException("Shop context is required");
        }
        return principal.getShopId();
    }
}
