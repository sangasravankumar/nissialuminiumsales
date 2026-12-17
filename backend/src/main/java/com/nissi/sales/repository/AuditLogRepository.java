package com.nissi.sales.repository;

import com.nissi.sales.entity.AuditLog;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long>, JpaSpecificationExecutor<AuditLog> {

    default List<AuditLog> findByShopIdFiltered(Long shopId, String action) {
        return findAllFiltered(shopId, action);
    }

    default List<AuditLog> findAllFiltered(Long shopId, String action) {
        Specification<AuditLog> spec = (root, cq, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (shopId != null) {
                predicates.add(cb.equal(root.get("shopId"), shopId));
            }
            if (StringUtils.hasText(action)) {
                predicates.add(cb.like(cb.upper(root.get("action")), "%" + action.trim().toUpperCase() + "%"));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
        return findAll(spec, Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id")));
    }
}
