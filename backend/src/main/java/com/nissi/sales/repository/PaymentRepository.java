package com.nissi.sales.repository;

import com.nissi.sales.common.enums.PaymentMode;
import com.nissi.sales.common.enums.PaymentType;
import com.nissi.sales.entity.Customer;
import com.nissi.sales.entity.Invoice;
import com.nissi.sales.entity.Payment;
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
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long>, JpaSpecificationExecutor<Payment> {

    LocalDate MIN_DATE = LocalDate.of(1970, 1, 1);
    LocalDate MAX_DATE = LocalDate.of(2100, 12, 31);

    Optional<Payment> findByIdAndShopId(Long id, Long shopId);

    List<Payment> findByShopIdAndInvoiceIdOrderByPaymentDateAscIdAsc(Long shopId, Long invoiceId);

    List<Payment> findByShopIdAndCustomerIdOrderByPaymentDateDescIdDesc(Long shopId, Long customerId);

    boolean existsByShopIdAndReferenceNumberIgnoreCase(Long shopId, String referenceNumber);

    @Query("""
            SELECT COALESCE(SUM(p.amount), 0) FROM Payment p
            WHERE p.invoice.id = :invoiceId
            """)
    BigDecimal sumAmountByInvoiceId(@Param("invoiceId") Long invoiceId);

    @Query("""
            SELECT COALESCE(SUM(p.amount), 0) FROM Payment p
            WHERE p.invoice.id = :invoiceId AND p.paymentType = 'ADVANCE'
            """)
    BigDecimal sumAdvanceByInvoiceId(@Param("invoiceId") Long invoiceId);

    default BigDecimal sumAdvanceByShopAndDateRange(Long shopId, LocalDate fromDate, LocalDate toDate) {
        return sumAdvanceByShopAndDateBetween(
                shopId,
                fromDate != null ? fromDate : MIN_DATE,
                toDate != null ? toDate : MAX_DATE
        );
    }

    @Query("""
            SELECT COALESCE(SUM(p.amount), 0) FROM Payment p
            WHERE p.shop.id = :shopId
              AND p.paymentType = 'ADVANCE'
              AND p.paymentDate >= :fromDate
              AND p.paymentDate <= :toDate
            """)
    BigDecimal sumAdvanceByShopAndDateBetween(@Param("shopId") Long shopId,
                                              @Param("fromDate") LocalDate fromDate,
                                              @Param("toDate") LocalDate toDate);

    default Specification<Payment> buildSearchSpec(Long shopId,
                                                   PaymentType type,
                                                   PaymentMode mode,
                                                   LocalDate fromDate,
                                                   LocalDate toDate,
                                                   String queryText) {
        return (root, cq, cb) -> {
            if (cq != null && cq.getResultType() != Long.class && cq.getResultType() != long.class) {
                root.fetch("invoice", JoinType.INNER);
                root.fetch("customer", JoinType.INNER);
            }
            Join<Payment, Invoice> invoice = StringUtils.hasText(queryText)
                    ? root.join("invoice", JoinType.INNER)
                    : null;
            Join<Payment, Customer> customer = StringUtils.hasText(queryText)
                    ? root.join("customer", JoinType.INNER)
                    : null;

            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("shop").get("id"), shopId));
            if (type != null) {
                predicates.add(cb.equal(root.get("paymentType"), type));
            }
            if (mode != null) {
                predicates.add(cb.equal(root.get("paymentMode"), mode));
            }
            if (fromDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("paymentDate"), fromDate));
            }
            if (toDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("paymentDate"), toDate));
            }
            if (StringUtils.hasText(queryText)) {
                String pattern = "%" + queryText.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("paymentNumber")), pattern),
                        cb.like(cb.lower(invoice.get("invoiceNumber")), pattern),
                        cb.like(cb.lower(customer.get("name")), pattern),
                        cb.like(customer.get("mobile"), "%" + queryText.trim() + "%"),
                        cb.like(cb.lower(cb.coalesce(root.get("referenceNumber"), "")), pattern)
                ));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    default List<Payment> searchByShop(Long shopId,
                                       PaymentType type,
                                       PaymentMode mode,
                                       LocalDate fromDate,
                                       LocalDate toDate,
                                       String queryText) {
        return findAll(
                buildSearchSpec(shopId, type, mode, fromDate, toDate, queryText),
                Sort.by(Sort.Order.desc("paymentDate"), Sort.Order.desc("id"))
        );
    }

    default Page<Payment> searchByShop(Long shopId,
                                       PaymentType type,
                                       PaymentMode mode,
                                       LocalDate fromDate,
                                       LocalDate toDate,
                                       String queryText,
                                       Pageable pageable) {
        return findAll(buildSearchSpec(shopId, type, mode, fromDate, toDate, queryText), pageable);
    }
}
