package com.nissi.sales.repository;

import com.nissi.sales.entity.Customer;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CustomerRepository extends JpaRepository<Customer, Long> {

    Optional<Customer> findByIdAndShopId(Long id, Long shopId);

    boolean existsByShopIdAndMobile(Long shopId, String mobile);

    boolean existsByShopIdAndMobileAndIdNot(Long shopId, String mobile, Long id);

    long countByShopId(Long shopId);

    List<Customer> findByShopIdOrderByCreatedAtDesc(Long shopId);

    Page<Customer> findByShopId(Long shopId, Pageable pageable);

    @Query("""
            SELECT c FROM Customer c
            WHERE c.shop.id = :shopId
              AND (
                LOWER(c.name) LIKE LOWER(CONCAT('%', :q, '%'))
                OR c.mobile LIKE CONCAT('%', :q, '%')
                OR c.whatsappNumber LIKE CONCAT('%', :q, '%')
                OR LOWER(COALESCE(c.siteName, '')) LIKE LOWER(CONCAT('%', :q, '%'))
              )
            ORDER BY c.createdAt DESC, c.id DESC
            """)
    List<Customer> searchByShopId(@Param("shopId") Long shopId, @Param("q") String query);

    @Query("""
            SELECT c FROM Customer c
            WHERE c.shop.id = :shopId
              AND (
                LOWER(c.name) LIKE LOWER(CONCAT('%', :q, '%'))
                OR c.mobile LIKE CONCAT('%', :q, '%')
                OR c.whatsappNumber LIKE CONCAT('%', :q, '%')
                OR LOWER(COALESCE(c.siteName, '')) LIKE LOWER(CONCAT('%', :q, '%'))
              )
            """)
    Page<Customer> searchByShopId(@Param("shopId") Long shopId, @Param("q") String query, Pageable pageable);
}
