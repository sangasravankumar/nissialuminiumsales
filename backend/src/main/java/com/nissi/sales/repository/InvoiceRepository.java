package com.nissi.sales.repository;

import com.nissi.sales.common.enums.PaymentStatus;
import com.nissi.sales.entity.Customer;
import com.nissi.sales.entity.Invoice;
import com.nissi.sales.entity.Quotation;
import jakarta.persistence.LockModeType;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public interface InvoiceRepository extends JpaRepository<Invoice, Long>, JpaSpecificationExecutor<Invoice> {

    LocalDate MIN_DATE = LocalDate.of(1970, 1, 1);
    LocalDate MAX_DATE = LocalDate.of(2100, 12, 31);

    Optional<Invoice> findByIdAndShopId(Long id, Long shopId);

    Optional<Invoice> findByFeedbackToken(String feedbackToken);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM Invoice i WHERE i.id = :id AND i.shop.id = :shopId")
    Optional<Invoice> findByIdAndShopIdForUpdate(@Param("id") Long id, @Param("shopId") Long shopId);

    @Query("""
            SELECT i FROM Invoice i
            JOIN FETCH i.customer c
            JOIN FETCH i.quotation q
            WHERE i.shop.id = :shopId
              AND i.remainingBalance > 0
            ORDER BY i.invoiceDate ASC, i.id ASC
            """)
    List<Invoice> findOutstandingByShopId(@Param("shopId") Long shopId);

    Optional<Invoice> findByQuotationIdAndShopId(Long quotationId, Long shopId);

    boolean existsByQuotationId(Long quotationId);

    List<Invoice> findByShopIdAndCustomerIdOrderByCreatedAtDesc(Long shopId, Long customerId);

    default Specification<Invoice> buildSearchSpec(Long shopId,
                                                   PaymentStatus status,
                                                   LocalDate fromDate,
                                                   LocalDate toDate,
                                                   String queryText) {
        return (root, cq, cb) -> {
            if (cq != null && cq.getResultType() != Long.class && cq.getResultType() != long.class) {
                root.fetch("customer", JoinType.INNER);
                root.fetch("quotation", JoinType.INNER);
            }
            Join<Invoice, Customer> customer = StringUtils.hasText(queryText)
                    ? root.join("customer", JoinType.INNER)
                    : null;
            Join<Invoice, Quotation> quotation = StringUtils.hasText(queryText)
                    ? root.join("quotation", JoinType.INNER)
                    : null;

            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("shop").get("id"), shopId));
            if (status != null) {
                predicates.add(cb.equal(root.get("paymentStatus"), status));
            }
            if (fromDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("invoiceDate"), fromDate));
            }
            if (toDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("invoiceDate"), toDate));
            }
            if (StringUtils.hasText(queryText)) {
                String pattern = "%" + queryText.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("invoiceNumber")), pattern),
                        cb.like(cb.lower(quotation.get("quotationNumber")), pattern),
                        cb.like(cb.lower(customer.get("name")), pattern),
                        cb.like(customer.get("mobile"), "%" + queryText.trim() + "%"),
                        cb.like(cb.lower(cb.coalesce(customer.get("siteName"), "")), pattern)
                ));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    default List<Invoice> searchByShop(Long shopId,
                                       PaymentStatus status,
                                       LocalDate fromDate,
                                       LocalDate toDate,
                                       String queryText) {
        return findAll(
                buildSearchSpec(shopId, status, fromDate, toDate, queryText),
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"))
        );
    }

    default Page<Invoice> searchByShop(Long shopId,
                                       PaymentStatus status,
                                       LocalDate fromDate,
                                       LocalDate toDate,
                                       String queryText,
                                       Pageable pageable) {
        return findAll(buildSearchSpec(shopId, status, fromDate, toDate, queryText), pageable);
    }

    default long countByShopAndDateRange(Long shopId, LocalDate fromDate, LocalDate toDate) {
        return countByShopAndDateBetween(
                shopId,
                fromDate != null ? fromDate : MIN_DATE,
                toDate != null ? toDate : MAX_DATE
        );
    }

    @Query("""
            SELECT COUNT(i) FROM Invoice i
            WHERE i.shop.id = :shopId
              AND i.invoiceDate >= :fromDate
              AND i.invoiceDate <= :toDate
            """)
    long countByShopAndDateBetween(@Param("shopId") Long shopId,
                                   @Param("fromDate") LocalDate fromDate,
                                   @Param("toDate") LocalDate toDate);

    default long countByShopStatusAndDateRange(Long shopId, PaymentStatus status, LocalDate fromDate, LocalDate toDate) {
        return countByShopStatusAndDateBetween(
                shopId,
                status,
                fromDate != null ? fromDate : MIN_DATE,
                toDate != null ? toDate : MAX_DATE
        );
    }

    @Query("""
            SELECT COUNT(i) FROM Invoice i
            WHERE i.shop.id = :shopId
              AND i.paymentStatus = :status
              AND i.invoiceDate >= :fromDate
              AND i.invoiceDate <= :toDate
            """)
    long countByShopStatusAndDateBetween(@Param("shopId") Long shopId,
                                         @Param("status") PaymentStatus status,
                                         @Param("fromDate") LocalDate fromDate,
                                         @Param("toDate") LocalDate toDate);

    default BigDecimal sumSalesByShopAndDateRange(Long shopId, LocalDate fromDate, LocalDate toDate) {
        return sumSalesByShopAndDateBetween(
                shopId,
                fromDate != null ? fromDate : MIN_DATE,
                toDate != null ? toDate : MAX_DATE
        );
    }

    @Query("""
            SELECT COALESCE(SUM(i.grandTotal), 0) FROM Invoice i
            WHERE i.shop.id = :shopId
              AND i.invoiceDate >= :fromDate
              AND i.invoiceDate <= :toDate
            """)
    BigDecimal sumSalesByShopAndDateBetween(@Param("shopId") Long shopId,
                                            @Param("fromDate") LocalDate fromDate,
                                            @Param("toDate") LocalDate toDate);

    default BigDecimal sumPendingByShopAndDateRange(Long shopId, LocalDate fromDate, LocalDate toDate) {
        return sumPendingByShopAndDateBetween(
                shopId,
                fromDate != null ? fromDate : MIN_DATE,
                toDate != null ? toDate : MAX_DATE
        );
    }

    @Query("""
            SELECT COALESCE(SUM(i.remainingBalance), 0) FROM Invoice i
            WHERE i.shop.id = :shopId
              AND i.invoiceDate >= :fromDate
              AND i.invoiceDate <= :toDate
            """)
    BigDecimal sumPendingByShopAndDateBetween(@Param("shopId") Long shopId,
                                              @Param("fromDate") LocalDate fromDate,
                                              @Param("toDate") LocalDate toDate);

    default BigDecimal sumReceivedByShopAndDateRange(Long shopId, LocalDate fromDate, LocalDate toDate) {
        return sumReceivedByShopAndDateBetween(
                shopId,
                fromDate != null ? fromDate : MIN_DATE,
                toDate != null ? toDate : MAX_DATE
        );
    }

    @Query("""
            SELECT COALESCE(SUM(i.amountReceived), 0) FROM Invoice i
            WHERE i.shop.id = :shopId
              AND i.invoiceDate >= :fromDate
              AND i.invoiceDate <= :toDate
            """)
    BigDecimal sumReceivedByShopAndDateBetween(@Param("shopId") Long shopId,
                                               @Param("fromDate") LocalDate fromDate,
                                               @Param("toDate") LocalDate toDate);
}
