package com.nissi.sales.repository;

import com.nissi.sales.entity.ShopOwner;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ShopOwnerRepository extends JpaRepository<ShopOwner, Long> {
    Optional<ShopOwner> findByMobile(String mobile);
    @Query("SELECT o FROM ShopOwner o JOIN FETCH o.shop WHERE o.id = :id")
    Optional<ShopOwner> findByIdWithShop(@Param("id") Long id);
    boolean existsByMobile(String mobile);
    List<ShopOwner> findByShopId(Long shopId);
    List<ShopOwner> findAllByOrderByIdAsc();
    Optional<ShopOwner> findFirstByShopIdOrderByIdAsc(Long shopId);
}
