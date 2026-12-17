package com.nissi.sales.repository;

import com.nissi.sales.entity.WhatsAppMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.util.StringUtils;

import java.util.List;

public interface WhatsAppMessageRepository extends JpaRepository<WhatsAppMessage, Long> {
    List<WhatsAppMessage> findByShopIdAndReferenceTypeAndReferenceIdOrderBySentAtDesc(
            Long shopId, String referenceType, Long referenceId);

    default List<WhatsAppMessage> findRecentByShopId(Long shopId, String referenceType) {
        if (StringUtils.hasText(referenceType)) {
            return findByShopAndRefType(shopId, referenceType.trim());
        }
        return findAllByShop(shopId);
    }

    @Query("""
            SELECT w FROM WhatsAppMessage w
            LEFT JOIN FETCH w.customer c
            WHERE w.shop.id = :shopId
            ORDER BY w.sentAt DESC, w.id DESC
            """)
    List<WhatsAppMessage> findAllByShop(@Param("shopId") Long shopId);

    @Query("""
            SELECT w FROM WhatsAppMessage w
            LEFT JOIN FETCH w.customer c
            WHERE w.shop.id = :shopId
              AND w.referenceType = :refType
            ORDER BY w.sentAt DESC, w.id DESC
            """)
    List<WhatsAppMessage> findByShopAndRefType(@Param("shopId") Long shopId, @Param("refType") String refType);
}
