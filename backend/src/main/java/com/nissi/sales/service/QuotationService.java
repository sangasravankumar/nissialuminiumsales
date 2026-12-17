package com.nissi.sales.service;

import com.nissi.sales.common.dto.PagedResponse;
import com.nissi.sales.common.enums.QuotationStatus;
import com.nissi.sales.common.enums.Role;
import com.nissi.sales.common.exception.BusinessException;
import com.nissi.sales.common.exception.ResourceNotFoundException;
import com.nissi.sales.dto.quotation.QuotationDtos.*;
import com.nissi.sales.dto.whatsapp.WhatsAppDtos.WhatsAppDispatchResult;
import com.nissi.sales.entity.*;
import com.nissi.sales.repository.*;
import com.nissi.sales.security.SecurityUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class QuotationService {

    private static final Logger log = LoggerFactory.getLogger(QuotationService.class);

    private final QuotationRepository quotationRepository;
    private final CustomerRepository customerRepository;
    private final ShopRepository shopRepository;
    private final InvoiceRepository invoiceRepository;
    private final WhatsAppCloudService whatsAppCloudService;
    private final AuditLogService auditLogService;
    private final PdfService pdfService;
    private final String frontendBaseUrl;
    private final int publicLinkExpiryDays;

    public QuotationService(QuotationRepository quotationRepository,
                            CustomerRepository customerRepository,
                            ShopRepository shopRepository,
                            InvoiceRepository invoiceRepository,
                            WhatsAppCloudService whatsAppCloudService,
                            AuditLogService auditLogService,
                            PdfService pdfService,
                            @Value("${app.frontend.base-url}") String frontendBaseUrl,
                            @Value("${app.quotation.public-link-expiry-days:14}") int publicLinkExpiryDays) {
        this.quotationRepository = quotationRepository;
        this.customerRepository = customerRepository;
        this.shopRepository = shopRepository;
        this.invoiceRepository = invoiceRepository;
        this.whatsAppCloudService = whatsAppCloudService;
        this.auditLogService = auditLogService;
        this.pdfService = pdfService;
        this.frontendBaseUrl = frontendBaseUrl.replaceAll("/+$", "");
        this.publicLinkExpiryDays = publicLinkExpiryDays;
    }

    @Transactional(readOnly = true)
    public List<QuotationSummaryResponse> list(QuotationStatus status, LocalDate fromDate, LocalDate toDate, String q) {
        Long shopId = SecurityUtils.requireShopId();
        return quotationRepository.searchByShop(shopId, status, fromDate, toDate, q).stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public PagedResponse<QuotationSummaryResponse> listPaged(QuotationStatus status,
                                                            LocalDate fromDate,
                                                            LocalDate toDate,
                                                            String q,
                                                            int page,
                                                            int size) {
        Long shopId = SecurityUtils.requireShopId();
        Pageable pageable = PageRequest.of(
                Math.max(0, page),
                Math.min(Math.max(1, size), 100),
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"))
        );
        Page<Quotation> result = quotationRepository.searchByShop(shopId, status, fromDate, toDate, q, pageable);
        return PagedResponse.from(result, this::toSummary);
    }

    @Transactional(readOnly = true)
    public QuotationResponse getById(Long id) {
        Long shopId = SecurityUtils.requireShopId();
        Quotation quotation = quotationRepository.findByIdAndShopId(id, shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found"));
        return toResponse(quotation);
    }

    @Transactional
    public QuotationResponse create(QuotationRequest req) {
        Long shopId = SecurityUtils.requireShopId();
        Long ownerId = SecurityUtils.currentUser().getUserId();

        Shop shop = shopRepository.findById(shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found"));
        Customer customer = customerRepository.findByIdAndShopId(req.customerId(), shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));

        long seq = shop.getNextQuotationSeq();
        shop.setNextQuotationSeq(seq + 1);
        shopRepository.save(shop);

        String quotationNumber = String.format("%s-%03d", shop.getQuotationPrefix(), seq);

        Quotation quotation = new Quotation();
        quotation.setShop(shop);
        quotation.setCustomer(customer);
        quotation.setQuotationNumber(quotationNumber);
        quotation.setStatus(QuotationStatus.DRAFT);
        quotation.setPublicToken(UUID.randomUUID().toString().replace("-", ""));
        quotation.setPublicTokenExpiresAt(Instant.now().plus(publicLinkExpiryDays, ChronoUnit.DAYS));

        applyRequestAndCalculate(quotation, req);
        Quotation saved = quotationRepository.save(quotation);

        // Generate and store PDF path against the quotation record
        String pdfPath = pdfService.generateAndStoreQuotationPdf(saved);
        saved.setPdfPath(pdfPath);
        quotationRepository.save(saved);

        auditLogService.log(shopId, Role.SHOP_OWNER, ownerId,
                "QUOTATION_CREATED", "Quotation", saved.getId(),
                "{\"quotationNumber\":\"" + quotationNumber + "\",\"grandTotal\":" + saved.getGrandTotal() + "}");

        if (shop.isAutoSendWhatsapp() && whatsAppCloudService.isCloudReady()) {
            try {
                dispatchQuotationWhatsApp(saved, shopId, ownerId);
            } catch (Exception ex) {
                log.warn("Auto WhatsApp dispatch skipped for quotation {}: {}", saved.getQuotationNumber(), ex.getMessage());
            }
        }

        return toResponse(saved);
    }

    @Transactional
    public QuotationResponse update(Long id, QuotationRequest req) {
        Long shopId = SecurityUtils.requireShopId();
        Long ownerId = SecurityUtils.currentUser().getUserId();

        Quotation quotation = quotationRepository.findByIdAndShopId(id, shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found"));

        if (quotation.getStatus() == QuotationStatus.ACCEPTED || quotation.getStatus() == QuotationStatus.REJECTED) {
            throw new BusinessException("Accepted or rejected quotations cannot be modified.");
        }

        Customer customer = customerRepository.findByIdAndShopId(req.customerId(), shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
        quotation.setCustomer(customer);

        applyRequestAndCalculate(quotation, req);
        Quotation saved = quotationRepository.save(quotation);

        String pdfPath = pdfService.generateAndStoreQuotationPdf(saved);
        saved.setPdfPath(pdfPath);
        quotationRepository.save(saved);

        auditLogService.log(shopId, Role.SHOP_OWNER, ownerId,
                "QUOTATION_UPDATED", "Quotation", saved.getId(), null);

        return toResponse(saved);
    }

    @Transactional
    public byte[] generatePdfBytes(Long id) {
        Long shopId = SecurityUtils.requireShopId();
        Quotation quotation = quotationRepository.findByIdAndShopId(id, shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found"));
        byte[] bytes = pdfService.renderQuotationPdfBytes(quotation);
        if (!StringUtils.hasText(quotation.getPdfPath())) {
            quotation.setPdfPath(pdfService.storePdfBytes(quotation, bytes));
            quotationRepository.save(quotation);
        }
        return bytes;
    }

    @Transactional
    public WhatsAppShareResponse shareViaWhatsApp(Long id) {
        Long shopId = SecurityUtils.requireShopId();
        Long ownerId = SecurityUtils.currentUser().getUserId();

        Quotation quotation = quotationRepository.findByIdAndShopId(id, shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found"));

        if (quotation.getStatus() == QuotationStatus.REJECTED || quotation.getStatus() == QuotationStatus.EXPIRED) {
            throw new BusinessException("Cannot share a rejected or expired quotation.");
        }

        return dispatchQuotationWhatsApp(quotation, shopId, ownerId);
    }

    private WhatsAppShareResponse dispatchQuotationWhatsApp(Quotation quotation, Long shopId, Long ownerId) {
        // Refresh public token expiry when sharing
        quotation.setPublicTokenExpiresAt(Instant.now().plus(publicLinkExpiryDays, ChronoUnit.DAYS));
        String reviewUrl = buildPublicReviewUrl(quotation.getPublicToken());
        String formattedTotal = formatInr(quotation.getGrandTotal());

        String messageText = """
                Dear Customer,

                Greetings from %s!

                Please find details of your quotation for the requested aluminium works.

                Quotation Number: %s
                Customer Name: %s
                Total Amount: %s

                Review & Accept/Reject Quotation:
                %s

                Please review the quotation and confirm your acceptance.

                Thank you for choosing %s."""
                .formatted(
                        quotation.getShop().getShopName(),
                        quotation.getQuotationNumber(),
                        quotation.getCustomer().getName(),
                        formattedTotal,
                        reviewUrl,
                        quotation.getShop().getShopName()
                );

        byte[] pdfBytes = pdfService.renderQuotationPdfBytes(quotation);
        String filename = quotation.getQuotationNumber().replaceAll("[^A-Za-z0-9_-]", "_") + ".pdf";
        WhatsAppDispatchResult dispatch = whatsAppCloudService.dispatchMessage(
                quotation.getShop(),
                quotation.getCustomer(),
                "QUOTATION",
                quotation.getId(),
                quotation.getCustomer().getWhatsappNumber(),
                messageText,
                pdfBytes,
                filename
        );

        quotation.setWhatsappSentAt(dispatch.sentAt());
        if (quotation.getStatus() == QuotationStatus.DRAFT) {
            quotation.setStatus(QuotationStatus.SENT);
        }
        quotationRepository.save(quotation);

        auditLogService.log(shopId, Role.SHOP_OWNER, ownerId,
                "QUOTATION_WHATSAPP_SHARED", "Quotation", quotation.getId(),
                "{\"channel\":\"" + dispatch.channel() + "\",\"status\":\"" + dispatch.status() + "\"}");

        return new WhatsAppShareResponse(
                quotation.getQuotationNumber(),
                dispatch.recipientNumber(),
                messageText,
                dispatch.whatsappUrl(),
                reviewUrl,
                dispatch.channel(),
                dispatch.status(),
                dispatch.pdfAttached(),
                dispatch.externalMessageId(),
                dispatch.errorMessage(),
                dispatch.sentAt()
        );
    }

    @Transactional
    public QuotationResponse updateStatusByShop(Long id, QuotationStatusUpdateRequest req) {
        Long shopId = SecurityUtils.requireShopId();
        Long ownerId = SecurityUtils.currentUser().getUserId();

        Quotation quotation = quotationRepository.findByIdAndShopId(id, shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found"));

        if (quotation.getStatus() == QuotationStatus.ACCEPTED || quotation.getStatus() == QuotationStatus.REJECTED) {
            throw new BusinessException("Quotation is already " + quotation.getStatus() + " and cannot be changed.");
        }

        if (req.status() != QuotationStatus.ACCEPTED
                && req.status() != QuotationStatus.REJECTED
                && req.status() != QuotationStatus.SENT
                && req.status() != QuotationStatus.EXPIRED) {
            throw new BusinessException("Invalid status transition to " + req.status());
        }

        if (req.status() == QuotationStatus.REJECTED) {
            if (!StringUtils.hasText(req.rejectionReason())) {
                throw new BusinessException("Please provide a rejection reason.");
            }
            quotation.setRejectionReason(req.rejectionReason().trim());
            quotation.setRespondedAt(Instant.now());
        } else if (req.status() == QuotationStatus.ACCEPTED) {
            quotation.setRespondedAt(Instant.now());
            quotation.setRejectionReason(null);
        }

        quotation.setStatus(req.status());
        Quotation saved = quotationRepository.save(quotation);

        auditLogService.log(shopId, Role.SHOP_OWNER, ownerId,
                "QUOTATION_STATUS_" + req.status().name(), "Quotation", saved.getId(), null);

        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public PublicQuotationResponse getPublicQuotation(String token) {
        Quotation q = quotationRepository.findByPublicToken(token)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation link is invalid"));
        boolean expired = q.getPublicTokenExpiresAt().isBefore(Instant.now())
                || q.getStatus() == QuotationStatus.EXPIRED;

        return new PublicQuotationResponse(
                q.getQuotationNumber(),
                q.getQuotationDate(),
                q.getValidUntil(),
                q.getStatus(),
                expired,
                q.getShop().getShopName(),
                q.getShop().getTagline(),
                q.getShop().getAddress(),
                q.getShop().getMobile(),
                q.getCustomer().getName(),
                q.getCustomer().getSiteName(),
                q.getSubtotal(),
                q.getDiscountAmount(),
                q.getAdditionalCharges(),
                q.getGrandTotal(),
                q.getAdvanceExpected(),
                q.getTermsAndConditions(),
                q.getNotes(),
                q.getRespondedAt(),
                q.getRejectionReason(),
                toItemResponses(q.getItems())
        );
    }

    @Transactional(readOnly = true)
    public byte[] getPublicQuotationPdf(String token) {
        Quotation q = quotationRepository.findByPublicToken(token)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation link is invalid"));
        return pdfService.renderQuotationPdfBytes(q);
    }

    @Transactional
    public PublicQuotationResponse respondPublicQuotation(String token, PublicQuotationDecisionRequest req) {
        Quotation q = quotationRepository.findByPublicToken(token)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation link is invalid"));

        if (q.getPublicTokenExpiresAt().isBefore(Instant.now()) || q.getStatus() == QuotationStatus.EXPIRED) {
            throw new BusinessException("This quotation link has expired. Please contact the shop.");
        }
        if (q.getStatus() == QuotationStatus.ACCEPTED || q.getStatus() == QuotationStatus.REJECTED) {
            throw new BusinessException("A response has already been recorded for this quotation.");
        }

        if (Boolean.TRUE.equals(req.accept())) {
            q.setStatus(QuotationStatus.ACCEPTED);
            q.setRespondedAt(Instant.now());
            q.setRejectionReason(null);
        } else {
            if (!StringUtils.hasText(req.rejectionReason())) {
                throw new BusinessException("Please enter a reason for rejecting the quotation.");
            }
            q.setStatus(QuotationStatus.REJECTED);
            q.setRespondedAt(Instant.now());
            q.setRejectionReason(req.rejectionReason().trim());
        }

        Quotation saved = quotationRepository.save(q);
        auditLogService.log(q.getShop().getId(), null, 0L,
                "CUSTOMER_QUOTATION_" + saved.getStatus().name(), "Quotation", saved.getId(), null);

        return getPublicQuotation(token);
    }

    private void applyRequestAndCalculate(Quotation quotation, QuotationRequest req) {
        quotation.setQuotationDate(req.quotationDate());
        quotation.setValidUntil(req.validUntil());
        quotation.setTermsAndConditions(req.termsAndConditions());
        quotation.setNotes(req.notes());

        quotation.getItems().clear();

        BigDecimal subtotal = BigDecimal.ZERO;
        int serial = 1;
        for (QuotationItemRequest itemReq : req.items()) {
            QuotationItem item = new QuotationItem();
            item.setQuotation(quotation);
            item.setSerialNo(serial++);
            item.setDescription(itemReq.description().trim());
            item.setUnit(itemReq.unit().trim().toUpperCase());

            BigDecimal totalQty;
            if (itemReq.measurements() != null && !itemReq.measurements().isEmpty()) {
                totalQty = BigDecimal.ZERO;
                int mOrder = 1;
                StringBuilder dimBuilder = new StringBuilder();
                for (MeasurementRequest mReq : itemReq.measurements()) {
                    int pieces = (mReq.pieces() != null && mReq.pieces() > 0) ? mReq.pieces() : 1;
                    BigDecimal area = mReq.width()
                            .multiply(mReq.height())
                            .multiply(BigDecimal.valueOf(pieces))
                            .setScale(2, RoundingMode.HALF_UP);

                    QuotationItemMeasurement measurement = new QuotationItemMeasurement();
                    measurement.setQuotationItem(item);
                    measurement.setSortOrder(mOrder++);
                    measurement.setLabel(StringUtils.hasText(mReq.label()) ? mReq.label().trim() : null);
                    measurement.setWidth(mReq.width().setScale(2, RoundingMode.HALF_UP));
                    measurement.setHeight(mReq.height().setScale(2, RoundingMode.HALF_UP));
                    measurement.setPieces(pieces);
                    measurement.setAreaOrQty(area);
                    item.getMeasurements().add(measurement);

                    totalQty = totalQty.add(area);
                    if (!dimBuilder.isEmpty()) {
                        dimBuilder.append(", ");
                    }
                    dimBuilder.append(stripZero(mReq.width())).append("×").append(stripZero(mReq.height()));
                    if (pieces > 1) {
                        dimBuilder.append("×").append(pieces);
                    }
                    dimBuilder.append("=").append(stripZero(area));
                }
                item.setDimensionsLabel(StringUtils.hasText(itemReq.dimensionsLabel())
                        ? itemReq.dimensionsLabel().trim()
                        : truncate(dimBuilder.toString(), 120));
            } else {
                totalQty = itemReq.totalQuantity() != null
                        ? itemReq.totalQuantity().setScale(2, RoundingMode.HALF_UP)
                        : BigDecimal.ONE.setScale(2, RoundingMode.HALF_UP);
                item.setDimensionsLabel(StringUtils.hasText(itemReq.dimensionsLabel())
                        ? itemReq.dimensionsLabel().trim()
                        : null);
            }

            BigDecimal rate = itemReq.rate().setScale(2, RoundingMode.HALF_UP);
            BigDecimal calculatedAmount = totalQty.multiply(rate).setScale(2, RoundingMode.HALF_UP);

            BigDecimal finalAmount;
            boolean manualOverride = itemReq.manualOverride() && itemReq.finalAmount() != null;
            if (manualOverride) {
                finalAmount = itemReq.finalAmount().setScale(2, RoundingMode.HALF_UP);
            } else {
                finalAmount = calculatedAmount;
            }

            item.setTotalQuantity(totalQty);
            item.setRate(rate);
            item.setCalculatedAmount(calculatedAmount);
            item.setFinalAmount(finalAmount);
            item.setManualOverride(manualOverride);

            quotation.getItems().add(item);
            subtotal = subtotal.add(finalAmount);
        }

        BigDecimal discount = req.discountAmount() != null
                ? req.discountAmount().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal extra = req.additionalCharges() != null
                ? req.additionalCharges().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal advance = req.advanceExpected() != null
                ? req.advanceExpected().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        if (discount.compareTo(subtotal) > 0) {
            throw new BusinessException("Discount cannot exceed subtotal (" + formatInr(subtotal) + ").");
        }

        BigDecimal grandTotal = subtotal.subtract(discount).add(extra).setScale(2, RoundingMode.HALF_UP);
        if (advance.compareTo(grandTotal) > 0) {
            throw new BusinessException("Advance expected cannot exceed grand total (" + formatInr(grandTotal) + ").");
        }

        quotation.setSubtotal(subtotal.setScale(2, RoundingMode.HALF_UP));
        quotation.setDiscountAmount(discount);
        quotation.setAdditionalCharges(extra);
        quotation.setGrandTotal(grandTotal);
        quotation.setAdvanceExpected(advance);
    }

    private QuotationSummaryResponse toSummary(Quotation q) {
        return new QuotationSummaryResponse(
                q.getId(),
                q.getQuotationNumber(),
                q.getQuotationDate(),
                q.getValidUntil(),
                q.getStatus(),
                q.getCustomer().getId(),
                q.getCustomer().getName(),
                q.getCustomer().getMobile(),
                q.getCustomer().getWhatsappNumber(),
                q.getCustomer().getSiteName(),
                q.getGrandTotal(),
                q.getWhatsappSentAt(),
                q.getRespondedAt(),
                q.getRejectionReason(),
                q.getCreatedAt()
        );
    }

    private QuotationResponse toResponse(Quotation q) {
        Invoice linkedInvoice = invoiceRepository.findByQuotationIdAndShopId(q.getId(), q.getShop().getId()).orElse(null);
        return new QuotationResponse(
                q.getId(),
                q.getQuotationNumber(),
                q.getQuotationDate(),
                q.getValidUntil(),
                q.getStatus(),
                q.getShop().getShopName(),
                q.getShop().getTagline(),
                q.getShop().getAddress(),
                q.getShop().getMobile(),
                q.getCustomer().getId(),
                q.getCustomer().getName(),
                q.getCustomer().getMobile(),
                q.getCustomer().getWhatsappNumber(),
                q.getCustomer().getAddress(),
                q.getCustomer().getSiteName(),
                q.getSubtotal(),
                q.getDiscountAmount(),
                q.getAdditionalCharges(),
                q.getGrandTotal(),
                q.getAdvanceExpected(),
                q.getTermsAndConditions(),
                q.getNotes(),
                buildPublicReviewUrl(q.getPublicToken()),
                q.getWhatsappSentAt(),
                q.getRespondedAt(),
                q.getRejectionReason(),
                linkedInvoice != null ? linkedInvoice.getId() : null,
                linkedInvoice != null ? linkedInvoice.getInvoiceNumber() : null,
                toItemResponses(q.getItems()),
                q.getCreatedAt(),
                q.getUpdatedAt()
        );
    }

    private List<QuotationItemResponse> toItemResponses(List<QuotationItem> items) {
        return items.stream().map(item -> new QuotationItemResponse(
                item.getId(),
                item.getSerialNo(),
                item.getDescription(),
                item.getDimensionsLabel(),
                item.getUnit(),
                item.getTotalQuantity(),
                item.getRate(),
                item.getCalculatedAmount(),
                item.getFinalAmount(),
                item.isManualOverride(),
                item.getMeasurements().stream().map(m -> new QuotationMeasurementResponse(
                        m.getId(),
                        m.getSortOrder(),
                        m.getLabel(),
                        m.getWidth(),
                        m.getHeight(),
                        m.getPieces(),
                        m.getAreaOrQty()
                )).collect(Collectors.toList())
        )).collect(Collectors.toList());
    }

    private String buildPublicReviewUrl(String token) {
        return frontendBaseUrl + "/q/" + token;
    }

    private String formatInr(BigDecimal amount) {
        NumberFormat nf = NumberFormat.getCurrencyInstance(Locale.of("en", "IN"));
        return nf.format(amount);
    }

    private String stripZero(BigDecimal val) {
        return val.stripTrailingZeros().toPlainString();
    }

    private String truncate(String s, int maxLen) {
        return s.length() <= maxLen ? s : s.substring(0, maxLen - 3) + "...";
    }
}
