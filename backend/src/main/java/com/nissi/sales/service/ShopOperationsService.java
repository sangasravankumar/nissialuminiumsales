package com.nissi.sales.service;

import com.nissi.sales.common.enums.Role;
import com.nissi.sales.common.exception.ResourceNotFoundException;
import com.nissi.sales.dto.advanced.AdvancedDtos.*;
import com.nissi.sales.dto.customer.CustomerDtos.CustomerResponse;
import com.nissi.sales.dto.invoice.InvoiceDtos.InvoiceSummaryResponse;
import com.nissi.sales.dto.payment.PaymentDtos.PaymentResponse;
import com.nissi.sales.dto.quotation.QuotationDtos.QuotationSummaryResponse;
import com.nissi.sales.entity.AuditLog;
import com.nissi.sales.entity.Shop;
import com.nissi.sales.repository.*;
import com.nissi.sales.security.SecurityUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ShopOperationsService {

    private final ShopRepository shopRepository;
    private final AuditLogRepository auditLogRepository;
    private final CustomerService customerService;
    private final QuotationService quotationService;
    private final InvoiceService invoiceService;
    private final PaymentService paymentService;
    private final CustomerRepository customerRepository;
    private final QuotationRepository quotationRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final CustomerFeedbackRepository feedbackRepository;
    private final WhatsAppMessageRepository whatsAppMessageRepository;
    private final AuditLogService auditLogService;

    public ShopOperationsService(ShopRepository shopRepository,
                                 AuditLogRepository auditLogRepository,
                                 CustomerService customerService,
                                 QuotationService quotationService,
                                 InvoiceService invoiceService,
                                 PaymentService paymentService,
                                 CustomerRepository customerRepository,
                                 QuotationRepository quotationRepository,
                                 InvoiceRepository invoiceRepository,
                                 PaymentRepository paymentRepository,
                                 CustomerFeedbackRepository feedbackRepository,
                                 WhatsAppMessageRepository whatsAppMessageRepository,
                                 AuditLogService auditLogService) {
        this.shopRepository = shopRepository;
        this.auditLogRepository = auditLogRepository;
        this.customerService = customerService;
        this.quotationService = quotationService;
        this.invoiceService = invoiceService;
        this.paymentService = paymentService;
        this.customerRepository = customerRepository;
        this.quotationRepository = quotationRepository;
        this.invoiceRepository = invoiceRepository;
        this.paymentRepository = paymentRepository;
        this.feedbackRepository = feedbackRepository;
        this.whatsAppMessageRepository = whatsAppMessageRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public ShopSettingsResponse getShopSettings() {
        Long shopId = SecurityUtils.requireShopId();
        Shop shop = shopRepository.findById(shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found"));
        return toSettingsResponse(shop);
    }

    @Transactional
    public ShopSettingsResponse updateShopSettings(UpdateShopSettingsRequest req) {
        Long shopId = SecurityUtils.requireShopId();
        Long ownerId = SecurityUtils.currentUser().getUserId();

        Shop shop = shopRepository.findById(shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found"));

        shop.setShopName(req.shopName().trim());
        shop.setTagline(req.tagline().trim());
        shop.setEmail(StringUtils.hasText(req.email()) ? req.email().trim() : null);
        shop.setAddress(req.address().trim());
        shop.setQuotationPrefix(req.quotationPrefix().trim().toUpperCase());
        shop.setInvoicePrefix(req.invoicePrefix().trim().toUpperCase());
        shop.setReceiptPrefix(req.receiptPrefix().trim().toUpperCase());
        if (req.autoSendWhatsapp() != null) {
            shop.setAutoSendWhatsapp(req.autoSendWhatsapp());
        }

        Shop saved = shopRepository.save(shop);
        auditLogService.log(shopId, Role.SHOP_OWNER, ownerId,
                "SHOP_SETTINGS_UPDATED", "Shop", shopId, null);

        return toSettingsResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<AuditLogResponse> listShopAuditLogs(String action) {
        Long shopId = SecurityUtils.requireShopId();
        return auditLogRepository.findByShopIdFiltered(shopId, action).stream()
                .limit(200)
                .map(this::toAuditResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AuditLogResponse> listAdminAuditLogs(Long shopId, String action) {
        return auditLogRepository.findAllFiltered(shopId, action).stream()
                .limit(200)
                .map(this::toAuditResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public GlobalSearchResponse globalSearch(String q) {
        String query = q != null ? q.trim() : "";
        if (!StringUtils.hasText(query)) {
            return new GlobalSearchResponse("", List.of(), List.of(), List.of(), List.of());
        }
        List<CustomerResponse> customers = customerService.searchPaged(query, 0, 6).items();
        List<QuotationSummaryResponse> quotations = quotationService.listPaged(null, null, null, query, 0, 6).items();
        List<InvoiceSummaryResponse> invoices = invoiceService.listPaged(null, null, null, query, 0, 6).items();
        List<PaymentResponse> payments = paymentService.listPaged(null, null, null, null, query, 0, 6).items();

        return new GlobalSearchResponse(query, customers, quotations, invoices, payments);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> exportShopBackupSnapshot() {
        Long shopId = SecurityUtils.requireShopId();
        Shop shop = shopRepository.findById(shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found"));

        Map<String, Object> backup = new LinkedHashMap<>();
        backup.put("exportedAt", Instant.now());
        backup.put("schemaVersion", "phase6-v1");
        backup.put("shop", toSettingsResponse(shop));
        backup.put("customers", customerService.search(""));
        backup.put("quotations", quotationRepository.searchByShop(shopId, null, null, null, null).stream()
                .map(q -> quotationService.getById(q.getId())).toList());
        backup.put("invoices", invoiceRepository.searchByShop(shopId, null, null, null, null).stream()
                .map(i -> invoiceService.getById(i.getId())).toList());
        backup.put("payments", paymentRepository.searchByShop(shopId, null, null, null, null, null).stream()
                .map(paymentService::toResponse).toList());
        backup.put("feedbacksCount", feedbackRepository.findByShopIdWithDetails(shopId).size());
        backup.put("whatsappLogsCount", whatsAppMessageRepository.findRecentByShopId(shopId, null).size());
        return backup;
    }

    private ShopSettingsResponse toSettingsResponse(Shop s) {
        return new ShopSettingsResponse(
                s.getId(),
                s.getShopCode(),
                s.getShopName(),
                s.getTagline(),
                s.getOwnerName(),
                s.getMobile(),
                s.getEmail(),
                s.getAddress(),
                s.getQuotationPrefix(),
                s.getInvoicePrefix(),
                s.getReceiptPrefix(),
                s.isAutoSendWhatsapp()
        );
    }

    private AuditLogResponse toAuditResponse(AuditLog a) {
        return new AuditLogResponse(
                a.getId(),
                a.getShopId(),
                a.getActorRole(),
                a.getActorId(),
                a.getAction(),
                a.getEntityType(),
                a.getEntityId(),
                a.getDetailsJson(),
                a.getCreatedAt()
        );
    }
}
