package com.nissi.sales.service;

import com.nissi.sales.common.enums.Role;
import com.nissi.sales.entity.AuditLog;
import com.nissi.sales.repository.AuditLogRepository;
import org.springframework.stereotype.Service;

@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    public void log(Long shopId, Role actorRole, Long actorId, String action,
                    String entityType, Long entityId, String details) {
        AuditLog entry = new AuditLog();
        entry.setShopId(shopId);
        entry.setActorRole(actorRole != null ? actorRole.name() : "PUBLIC");
        entry.setActorId(actorId != null ? actorId : 0L);
        entry.setAction(action);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId);
        entry.setDetailsJson(details);
        auditLogRepository.save(entry);
    }
}
