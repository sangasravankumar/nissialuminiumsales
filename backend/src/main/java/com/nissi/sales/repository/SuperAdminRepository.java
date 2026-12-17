package com.nissi.sales.repository;

import com.nissi.sales.entity.SuperAdmin;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SuperAdminRepository extends JpaRepository<SuperAdmin, Long> {
    Optional<SuperAdmin> findByEmailIgnoreCase(String email);
    Optional<SuperAdmin> findByMobile(String mobile);
    boolean existsByEmailIgnoreCase(String email);
}
