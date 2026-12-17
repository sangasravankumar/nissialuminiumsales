package com.nissi.sales.repository;

import com.nissi.sales.entity.CustomerFeedback;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CustomerFeedbackRepository extends JpaRepository<CustomerFeedback, Long> {

    Optional<CustomerFeedback> findByIdAndShopId(Long id, Long shopId);

    Optional<CustomerFeedback> findByInvoiceId(Long invoiceId);

    @Query("""
            SELECT f FROM CustomerFeedback f
            JOIN FETCH f.customer c
            JOIN FETCH f.invoice i
            WHERE f.shop.id = :shopId
            ORDER BY f.submittedAt DESC, f.id DESC
            """)
    List<CustomerFeedback> findByShopIdWithDetails(@Param("shopId") Long shopId);

    @Query("""
            SELECT f FROM CustomerFeedback f
            JOIN FETCH f.customer c
            JOIN FETCH f.invoice i
            WHERE f.shop.id = :shopId AND c.id = :customerId
            ORDER BY f.submittedAt DESC, f.id DESC
            """)
    List<CustomerFeedback> findByShopIdAndCustomerId(@Param("shopId") Long shopId, @Param("customerId") Long customerId);
}
