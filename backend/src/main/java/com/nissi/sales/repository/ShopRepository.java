package com.nissi.sales.repository;

import com.nissi.sales.entity.Shop;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ShopRepository extends JpaRepository<Shop, Long> {
    Optional<Shop> findByShopCode(String shopCode);
    boolean existsByShopCode(String shopCode);
    long countByActive(boolean active);
    List<Shop> findAllByOrderByCreatedAtDesc();
}
