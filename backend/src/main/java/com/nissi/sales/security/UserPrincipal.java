package com.nissi.sales.security;

import com.nissi.sales.common.enums.Role;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

public class UserPrincipal implements UserDetails {

    private final Long userId;
    private final Long shopId;
    private final Role role;
    private final String identifier;
    private final String fullName;
    private final String passwordHash;
    private final boolean active;
    private final boolean mustChangePassword;

    public UserPrincipal(Long userId, Long shopId, Role role, String identifier,
                         String fullName, String passwordHash, boolean active, boolean mustChangePassword) {
        this.userId = userId;
        this.shopId = shopId;
        this.role = role;
        this.identifier = identifier;
        this.fullName = fullName;
        this.passwordHash = passwordHash;
        this.active = active;
        this.mustChangePassword = mustChangePassword;
    }

    public Long getUserId() { return userId; }
    public Long getShopId() { return shopId; }
    public Role getRole() { return role; }
    public String getIdentifier() { return identifier; }
    public String getFullName() { return fullName; }
    public boolean isMustChangePassword() { return mustChangePassword; }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    @Override
    public String getPassword() { return passwordHash; }

    @Override
    public String getUsername() { return identifier; }

    @Override
    public boolean isAccountNonExpired() { return true; }

    @Override
    public boolean isAccountNonLocked() { return active; }

    @Override
    public boolean isCredentialsNonExpired() { return true; }

    @Override
    public boolean isEnabled() { return active; }
}
