package com.nissi.sales.repository;

import com.nissi.sales.common.enums.QuotationStatus;
import com.nissi.sales.entity.Customer;
import com.nissi.sales.entity.Quotation;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface QuotationRepository extends JpaRepository<Quotation, Long>, JpaSpecificationExecutor<Quotation> {

    LocalDate MIN_DATE = LocalDate.of(1970, 1, 1);
    LocalDate MAX_DATE = LocalDate.of(2100, 12, 31);

    Optional<Quotation> findByIdAndShopId(Long id, Long shopId);

    Optional<Quotation> findByPublicToken(String publicToken);

    List<Quotation> findByShopIdAndCustomerIdOrderByCreatedAtDesc(Long shopId, Long customerId);

    @Query("""
            SELECT q.customer.id, COUNT(q) FROM Quotation q
            WHERE q.shop.id = :shopId
              AND q.customer.id IN :customerIds
            GROUP BY q.customer.id
            """)
    List<Object[]> countByShopIdAndCustomerIds(@Param("shopId") Long shopId,
                                               @Param("customerIds") Collection<Long> customerIds);

    @Query("""
            SELECT q.shop.id,
                   COUNT(q),
                   COALESCE(SUM(CASE WHEN q.status = 'ACCEPTED' THEN q.grandTotal ELSE 0 END), 0)
            FROM Quotation q
            GROUP BY q.shop.id
            """)
    List<Object[]> summarizeByShop();

    default Specification<Quotation> buildSearchSpec(Long shopId,
                                                     QuotationStatus status,
                                                     LocalDate fromDate,
                                                     LocalDate toDate,
                                                     String queryText) {
        return (root, cq, cb) -> {
            if (cq != null && cq.getResultType() != Long.class && cq.getResultType() != long.class) {
                root.fetch("customer", JoinType.INNER);
            }
            Join<Quotation, Customer> customer = StringUtils.hasText(queryText)
                    ? root.join("customer", JoinType.INNER)
                    : null;

            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("shop").get("id"), shopId));
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (fromDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("quotationDate"), fromDate));
            }
            if (toDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("quotationDate"), toDate));
            }
            if (StringUtils.hasText(queryText)) {
                String pattern = "%" + queryText.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("quotationNumber")), pattern),
                        cb.like(cb.lower(customer.get("name")), pattern),
                        cb.like(customer.get("mobile"), "%" + queryText.trim() + "%"),
                        cb.like(cb.lower(cb.coalesce(customer.get("siteName"), "")), pattern)
                ));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    default List<Quotation> searchByShop(Long shopId,
                                         QuotationStatus status,
                                         LocalDate fromDate,
                                         LocalDate toDate,
                                         String queryText) {
        return findAll(
                buildSearchSpec(shopId, status, fromDate, toDate, queryText),
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"))
        );
    }

    default Page<Quotation> searchByShop(Long shopId,
                                         QuotationStatus status,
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
            SELECT COUNT(q) FROM Quotation q
            WHERE q.shop.id = :shopId
              AND q.quotationDate >= :fromDate
              AND q.quotationDate <= :toDate
            """)
    long countByShopAndDateBetween(@Param("shopId") Long shopId,
                                   @Param("fromDate") LocalDate fromDate,
                                   @Param("toDate") LocalDate toDate);

    default long countByShopStatusAndDateRange(Long shopId, QuotationStatus status, LocalDate fromDate, LocalDate toDate) {
        return countByShopStatusAndDateBetween(
                shopId,
                status,
                fromDate != null ? fromDate : MIN_DATE,
                toDate != null ? toDate : MAX_DATE
        );
    }

    @Query("""
            SELECT COUNT(q) FROM Quotation q
            WHERE q.shop.id = :shopId
              AND q.status = :status
              AND q.quotationDate >= :fromDate
              AND q.quotationDate <= :toDate
            """)
    long countByShopStatusAndDateBetween(@Param("shopId") Long shopId,
                                         @Param("status") QuotationStatus status,
                                         @Param("fromDate") LocalDate fromDate,
                                         @Param("toDate") LocalDate toDate);

    default BigDecimal sumAcceptedAmountByShopAndDateRange(Long shopId, LocalDate fromDate, LocalDate toDate) {
        return sumAcceptedAmountByShopAndDateBetween(
                shopId,
                fromDate != null ? fromDate : MIN_DATE,
                toDate != null ? toDate : MAX_DATE
        );
    }

    @Query("""
            SELECT COALESCE(SUM(q.grandTotal), 0) FROM Quotation q
            WHERE q.shop.id = :shopId
              AND q.status = 'ACCEPTED'
              AND q.quotationDate >= :fromDate
              AND q.quotationDate <= :toDate
            """)
    BigDecimal sumAcceptedAmountByShopAndDateBetween(@Param("shopId") Long shopId,
                                                     @Param("fromDate") LocalDate fromDate,
                                                     @Param("toDate") LocalDate toDate);

    @Query("SELECT COALESCE(SUM(q.grandTotal), 0) FROM Quotation q WHERE q.status = 'ACCEPTED'")
    BigDecimal sumAllAcceptedQuotationSales();

    long countByShopId(Long shopId);

    @Query("SELECT COALESCE(SUM(q.grandTotal), 0) FROM Quotation q WHERE q.shop.id = :shopId AND q.status = 'ACCEPTED'")
    BigDecimal sumAcceptedAmountByShop(@Param("shopId") Long shopId);
}
