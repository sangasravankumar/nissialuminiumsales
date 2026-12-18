package com.nissi.sales.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nissi.sales.common.dto.ErrorResponse;
import com.nissi.sales.common.enums.Role;
import com.nissi.sales.entity.ShopOwner;
import com.nissi.sales.entity.SuperAdmin;
import com.nissi.sales.repository.ShopOwnerRepository;
import com.nissi.sales.repository.SuperAdminRepository;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtTokenProvider jwtTokenProvider;
    private final SuperAdminRepository superAdminRepository;
    private final ShopOwnerRepository shopOwnerRepository;
    private final ObjectMapper objectMapper;

    public JwtAuthFilter(JwtTokenProvider jwtTokenProvider,
                         SuperAdminRepository superAdminRepository,
                         ShopOwnerRepository shopOwnerRepository,
                         ObjectMapper objectMapper) {
        this.jwtTokenProvider = jwtTokenProvider;
        this.superAdminRepository = superAdminRepository;
        this.shopOwnerRepository = shopOwnerRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return path.equals("/api/v1/auth/admin/login")
                || path.equals("/api/v1/auth/shop/login")
                || path.equals("/api/v1/auth/shop/forgot-password")
                || path.startsWith("/api/v1/public/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (!StringUtils.hasText(header) || !header.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = header.substring(7);
        if (!jwtTokenProvider.validateToken(token)) {
            filterChain.doFilter(request, response);
            return;
        }

        Claims claims = jwtTokenProvider.parseClaims(token);
        Role role = jwtTokenProvider.extractRole(claims);
        Long userId = jwtTokenProvider.extractUserId(claims);

        UserPrincipal principal = loadActivePrincipal(role, userId);
        if (principal == null || !principal.isEnabled()) {
            writeError(response, request, HttpStatus.UNAUTHORIZED, "Account is inactive or unavailable.");
            return;
        }

        // Enforce mandatory password change after first login or admin password reset
        if (principal.getRole() == Role.SHOP_OWNER && principal.isMustChangePassword()) {
            String path = request.getRequestURI();
            boolean allowed = path.equals("/api/v1/auth/shop/change-password")
                    || path.equals("/api/v1/auth/me");
            if (!allowed) {
                writeError(response, request, HttpStatus.FORBIDDEN,
                        "Password change required before accessing shop operations.");
                return;
            }
        }

        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                principal, null, principal.getAuthorities());
        auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
        SecurityContextHolder.getContext().setAuthentication(auth);

        filterChain.doFilter(request, response);
    }

    private UserPrincipal loadActivePrincipal(Role role, Long userId) {
        if (role == Role.SUPER_ADMIN) {
            SuperAdmin admin = superAdminRepository.findById(userId).orElse(null);
            if (admin == null || !admin.isActive()) {
                return null;
            }
            return new UserPrincipal(admin.getId(), null, Role.SUPER_ADMIN,
                    admin.getEmail(), admin.getName(), admin.getPasswordHash(),
                    admin.isActive(), false);
        }

        ShopOwner owner = shopOwnerRepository.findByIdWithShop(userId).orElse(null);
        if (owner == null || !owner.isActive() || !owner.getShop().isActive()) {
            return null;
        }
        return new UserPrincipal(owner.getId(), owner.getShop().getId(), Role.SHOP_OWNER,
                owner.getMobile(), owner.getFullName(), owner.getPasswordHash(),
                true, owner.isMustChangePassword());
    }

    private void writeError(HttpServletResponse response, HttpServletRequest request,
                            HttpStatus status, String message) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        ErrorResponse error = new ErrorResponse(status.value(), status.getReasonPhrase(), message, request.getRequestURI(), null);
        response.getWriter().write(objectMapper.writeValueAsString(error));
    }
}
