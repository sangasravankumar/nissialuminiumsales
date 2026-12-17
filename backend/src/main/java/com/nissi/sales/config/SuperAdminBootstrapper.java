package com.nissi.sales.config;

import com.nissi.sales.entity.SuperAdmin;
import com.nissi.sales.repository.SuperAdminRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class SuperAdminBootstrapper implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(SuperAdminBootstrapper.class);

    private final SuperAdminRepository superAdminRepository;
    private final PasswordEncoder passwordEncoder;
    private final boolean enabled;
    private final String name;
    private final String email;
    private final String mobile;
    private final String password;

    public SuperAdminBootstrapper(
            SuperAdminRepository superAdminRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.super-admin.bootstrap.enabled:true}") boolean enabled,
            @Value("${app.super-admin.bootstrap.name}") String name,
            @Value("${app.super-admin.bootstrap.email}") String email,
            @Value("${app.super-admin.bootstrap.mobile}") String mobile,
            @Value("${app.super-admin.bootstrap.password}") String password) {
        this.superAdminRepository = superAdminRepository;
        this.passwordEncoder = passwordEncoder;
        this.enabled = enabled;
        this.name = name;
        this.email = email;
        this.mobile = mobile;
        this.password = password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!enabled || superAdminRepository.count() > 0) {
            return;
        }
        SuperAdmin admin = new SuperAdmin();
        admin.setName(name);
        admin.setEmail(email);
        admin.setMobile(mobile);
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setActive(true);
        superAdminRepository.save(admin);
        log.info("Bootstrapped initial Super Admin account: {}", email);
    }
}
