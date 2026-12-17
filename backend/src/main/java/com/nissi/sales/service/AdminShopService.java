package com.nissi.sales.service;

import com.nissi.sales.common.enums.Role;
import com.nissi.sales.common.exception.BusinessException;
import com.nissi.sales.common.exception.ResourceNotFoundException;
import com.nissi.sales.common.util.PhoneUtils;
import com.nissi.sales.dto.admin.AdminDtos.*;
import com.nissi.sales.entity.Shop;
import com.nissi.sales.entity.ShopOwner;
import com.nissi.sales.entity.SuperAdmin;
import com.nissi.sales.repository.InvoiceRepository;
import com.nissi.sales.repository.QuotationRepository;
import com.nissi.sales.repository.ShopOwnerRepository;
import com.nissi.sales.repository.ShopRepository;
import com.nissi.sales.repository.SuperAdminRepository;
import com.nissi.sales.security.SecurityUtils;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AdminShopService {

    private final ShopRepository shopRepository;
    private final ShopOwnerRepository shopOwnerRepository;
    private final SuperAdminRepository superAdminRepository;
    private final QuotationRepository quotationRepository;
    private final InvoiceRepository invoiceRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    public AdminShopService(ShopRepository shopRepository,
                            ShopOwnerRepository shopOwnerRepository,
                            SuperAdminRepository superAdminRepository,
                            QuotationRepository quotationRepository,
                            InvoiceRepository invoiceRepository,
                            PasswordEncoder passwordEncoder,
                            AuditLogService auditLogService) {
        this.shopRepository = shopRepository;
        this.shopOwnerRepository = shopOwnerRepository;
        this.superAdminRepository = superAdminRepository;
        this.quotationRepository = quotationRepository;
        this.invoiceRepository = invoiceRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public AdminDashboardResponse getDashboard() {
        long totalShops = shopRepository.count();
        long activeShops = shopRepository.countByActive(true);
        long inactiveShops = shopRepository.countByActive(false);
        long totalQuotations = quotationRepository.count();
        long totalInvoices = invoiceRepository.count();
        BigDecimal overallSales = quotationRepository.sumAllAcceptedQuotationSales();

        List<ShopSummaryResponse> shops = listShops();
        return new AdminDashboardResponse(
                totalShops,
                activeShops,
                inactiveShops,
                totalQuotations,
                totalInvoices,
                overallSales != null ? overallSales : BigDecimal.ZERO,
                shops
        );
    }

    @Transactional(readOnly = true)
    public List<ShopSummaryResponse> listShops() {
        List<Shop> shops = shopRepository.findAllByOrderByCreatedAtDesc();
        if (shops.isEmpty()) {
            return List.of();
        }
        Map<Long, ShopOwner> primaryOwnerByShop = new HashMap<>();
        for (ShopOwner owner : shopOwnerRepository.findAllByOrderByIdAsc()) {
            primaryOwnerByShop.putIfAbsent(owner.getShop().getId(), owner);
        }
        Map<Long, long[]> countsByShop = new HashMap<>();
        Map<Long, BigDecimal> salesByShop = new HashMap<>();
        for (Object[] row : quotationRepository.summarizeByShop()) {
            Long sid = ((Number) row[0]).longValue();
            long cnt = ((Number) row[1]).longValue();
            BigDecimal sum = row[2] instanceof BigDecimal bd ? bd : BigDecimal.ZERO;
            countsByShop.put(sid, new long[]{cnt});
            salesByShop.put(sid, sum);
        }
        return shops.stream()
                .map(s -> toSummary(
                        s,
                        primaryOwnerByShop.get(s.getId()),
                        countsByShop.getOrDefault(s.getId(), new long[]{0L})[0],
                        salesByShop.getOrDefault(s.getId(), BigDecimal.ZERO)
                ))
                .toList();
    }

    @Transactional
    public ShopSummaryResponse createShopWithOwner(CreateShopRequest req) {
        String normalizedMobile = PhoneUtils.normalizeIndianMobile(req.mobile());
        if (shopOwnerRepository.existsByMobile(normalizedMobile)) {
            throw new BusinessException("A shop owner with mobile number " + normalizedMobile + " already exists.");
        }

        Long adminId = SecurityUtils.currentUser().getUserId();
        SuperAdmin admin = superAdminRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("Super Admin not found"));

        Shop shop = new Shop();
        shop.setShopCode(generateUniqueShopCode());
        shop.setShopName(req.shopName().trim());
        shop.setTagline(StringUtils.hasText(req.tagline()) ? req.tagline().trim() : "Sales & Services");
        shop.setOwnerName(req.ownerName().trim());
        shop.setMobile(normalizedMobile);
        shop.setEmail(StringUtils.hasText(req.email()) ? req.email().trim() : null);
        shop.setAddress(req.address().trim());
        shop.setQuotationPrefix(StringUtils.hasText(req.quotationPrefix())
                ? req.quotationPrefix().trim().toUpperCase()
                : "NAW-QUO");
        shop.setActive(true);
        shop.setCreatedBy(admin);

        Shop savedShop = shopRepository.save(shop);

        ShopOwner owner = new ShopOwner();
        owner.setShop(savedShop);
        owner.setFullName(req.ownerName().trim());
        owner.setMobile(normalizedMobile);
        owner.setEmail(shop.getEmail());
        owner.setPasswordHash(passwordEncoder.encode(req.temporaryPassword()));
        owner.setMustChangePassword(true);
        owner.setActive(true);
        shopOwnerRepository.save(owner);

        auditLogService.log(savedShop.getId(), Role.SUPER_ADMIN, adminId,
                "SHOP_PROVISIONED", "Shop", savedShop.getId(),
                "{\"shopCode\":\"" + savedShop.getShopCode() + "\",\"ownerMobile\":\"" + normalizedMobile + "\"}");

        return toSummary(savedShop);
    }

    @Transactional
    public ShopSummaryResponse updateShopStatus(Long shopId, boolean active) {
        Shop shop = shopRepository.findById(shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found"));

        shop.setActive(active);
        shopRepository.save(shop);

        List<ShopOwner> owners = shopOwnerRepository.findByShopId(shopId);
        for (ShopOwner owner : owners) {
            owner.setActive(active);
        }
        shopOwnerRepository.saveAll(owners);

        Long adminId = SecurityUtils.currentUser().getUserId();
        auditLogService.log(shopId, Role.SUPER_ADMIN, adminId,
                active ? "SHOP_ACTIVATED" : "SHOP_DEACTIVATED", "Shop", shopId, null);

        return toSummary(shop);
    }

    @Transactional
    public ShopSummaryResponse resetOwnerPassword(Long shopId, String temporaryPassword) {
        Shop shop = shopRepository.findById(shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found"));

        ShopOwner owner = shopOwnerRepository.findFirstByShopIdOrderByIdAsc(shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Shop owner account not found for this shop"));

        owner.setPasswordHash(passwordEncoder.encode(temporaryPassword));
        owner.setMustChangePassword(true);
        shopOwnerRepository.save(owner);

        Long adminId = SecurityUtils.currentUser().getUserId();
        auditLogService.log(shopId, Role.SUPER_ADMIN, adminId,
                "OWNER_PASSWORD_RESET", "ShopOwner", owner.getId(), null);

        return toSummary(shop);
    }

    private ShopSummaryResponse toSummary(Shop shop) {
        ShopOwner owner = shopOwnerRepository.findFirstByShopIdOrderByIdAsc(shop.getId()).orElse(null);
        long quoteCount = quotationRepository.countByShopId(shop.getId());
        BigDecimal acceptedSales = quotationRepository.sumAcceptedAmountByShop(shop.getId());
        return toSummary(shop, owner, quoteCount, acceptedSales);
    }

    private ShopSummaryResponse toSummary(Shop shop, ShopOwner owner, long quoteCount, BigDecimal acceptedSales) {
        return new ShopSummaryResponse(
                shop.getId(),
                shop.getShopCode(),
                shop.getShopName(),
                shop.getTagline(),
                shop.getOwnerName(),
                shop.getMobile(),
                shop.getEmail(),
                shop.getAddress(),
                shop.getQuotationPrefix(),
                shop.isActive(),
                owner != null && owner.isMustChangePassword(),
                quoteCount,
                acceptedSales != null ? acceptedSales : BigDecimal.ZERO,
                owner != null ? owner.getLastLoginAt() : null,
                shop.getCreatedAt()
        );
    }

    private String generateUniqueShopCode() {
        String candidate;
        do {
            candidate = "NAW-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        } while (shopRepository.existsByShopCode(candidate));
        return candidate;
    }
}
