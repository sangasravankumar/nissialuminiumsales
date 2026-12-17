package com.nissi.sales.service;

import com.nissi.sales.common.dto.PagedResponse;
import com.nissi.sales.common.enums.PaymentStatus;
import com.nissi.sales.common.enums.QuotationStatus;
import com.nissi.sales.common.enums.Role;
import com.nissi.sales.common.exception.BusinessException;
import com.nissi.sales.common.exception.ResourceNotFoundException;
import com.nissi.sales.dto.invoice.InvoiceDtos.*;
import com.nissi.sales.dto.quotation.QuotationDtos.QuotationMeasurementResponse;
import com.nissi.sales.dto.whatsapp.WhatsAppDtos.WhatsAppDispatchResult;
import com.nissi.sales.entity.*;
import com.nissi.sales.repository.InvoiceRepository;
import com.nissi.sales.repository.QuotationRepository;
import com.nissi.sales.repository.ShopRepository;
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
import java.text.NumberFormat;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class InvoiceService {

    private static final Logger log = LoggerFactory.getLogger(InvoiceService.class);

    private final InvoiceRepository invoiceRepository;
    private final QuotationRepository quotationRepository;
    private final ShopRepository shopRepository;
    private final WhatsAppCloudService whatsAppCloudService;
    private final PdfService pdfService;
    private final AuditLogService auditLogService;
    private final String frontendBaseUrl;
    private final int feedbackExpiryDays;

    public InvoiceService(InvoiceRepository invoiceRepository,
                          QuotationRepository quotationRepository,
                          ShopRepository shopRepository,
                          WhatsAppCloudService whatsAppCloudService,
                          PdfService pdfService,
                          AuditLogService auditLogService,
                          @Value("${app.frontend.base-url}") String frontendBaseUrl,
                          @Value("${app.feedback.link-expiry-days:30}") int feedbackExpiryDays) {
        this.invoiceRepository = invoiceRepository;
        this.quotationRepository = quotationRepository;
        this.shopRepository = shopRepository;
        this.whatsAppCloudService = whatsAppCloudService;
        this.pdfService = pdfService;
        this.auditLogService = auditLogService;
        this.frontendBaseUrl = frontendBaseUrl.replaceAll("/+$", "");
        this.feedbackExpiryDays = feedbackExpiryDays;
    }

    @Transactional(readOnly = true)
    public List<InvoiceSummaryResponse> list(PaymentStatus status, LocalDate fromDate, LocalDate toDate, String q) {
        Long shopId = SecurityUtils.requireShopId();
        return invoiceRepository.searchByShop(shopId, status, fromDate, toDate, q).stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public PagedResponse<InvoiceSummaryResponse> listPaged(PaymentStatus status,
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
        Page<Invoice> result = invoiceRepository.searchByShop(shopId, status, fromDate, toDate, q, pageable);
        return PagedResponse.from(result, this::toSummary);
    }

    @Transactional(readOnly = true)
    public InvoiceResponse getById(Long id) {
        Long shopId = SecurityUtils.requireShopId();
        Invoice invoice = invoiceRepository.findByIdAndShopId(id, shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found"));
        return toResponse(invoice);
    }

    @Transactional
    public InvoiceResponse createFromQuotation(Long quotationId, CreateInvoiceRequest req) {
        Long shopId = SecurityUtils.requireShopId();
        Long ownerId = SecurityUtils.currentUser().getUserId();

        Quotation quotation = quotationRepository.findByIdAndShopId(quotationId, shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found"));

        if (quotation.getStatus() != QuotationStatus.ACCEPTED) {
            throw new BusinessException("Invoice can only be generated from an ACCEPTED quotation.");
        }

        if (invoiceRepository.existsByQuotationId(quotationId)) {
            throw new BusinessException("An invoice has already been generated for quotation " + quotation.getQuotationNumber());
        }

        Shop shop = shopRepository.findById(shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found"));

        long seq = shop.getNextInvoiceSeq();
        shop.setNextInvoiceSeq(seq + 1);
        shopRepository.save(shop);

        String invoiceNumber = String.format("%s-%03d", shop.getInvoicePrefix(), seq);

        Invoice invoice = new Invoice();
        invoice.setShop(shop);
        invoice.setCustomer(quotation.getCustomer());
        invoice.setQuotation(quotation);
        invoice.setInvoiceNumber(invoiceNumber);
        invoice.setInvoiceDate(req != null && req.invoiceDate() != null ? req.invoiceDate() : LocalDate.now());
        invoice.setDueDate(req != null ? req.dueDate() : null);
        invoice.setPaymentStatus(PaymentStatus.UNPAID);
        invoice.setSubtotal(quotation.getSubtotal());
        invoice.setDiscountAmount(quotation.getDiscountAmount());
        invoice.setAdditionalCharges(quotation.getAdditionalCharges());
        invoice.setGrandTotal(quotation.getGrandTotal());
        invoice.setAdvancePayment(BigDecimal.ZERO);
        invoice.setAmountReceived(BigDecimal.ZERO);
        invoice.setRemainingBalance(quotation.getGrandTotal());
        invoice.setTermsAndConditions(req != null && StringUtils.hasText(req.termsAndConditions())
                ? req.termsAndConditions().trim()
                : quotation.getTermsAndConditions());
        invoice.setNotes(req != null && StringUtils.hasText(req.notes())
                ? req.notes().trim()
                : quotation.getNotes());

        for (QuotationItem qItem : quotation.getItems()) {
            InvoiceItem invItem = new InvoiceItem();
            invItem.setInvoice(invoice);
            invItem.setSerialNo(qItem.getSerialNo());
            invItem.setDescription(qItem.getDescription());
            invItem.setDimensionsLabel(qItem.getDimensionsLabel());
            invItem.setUnit(qItem.getUnit());
            invItem.setTotalQuantity(qItem.getTotalQuantity());
            invItem.setRate(qItem.getRate());
            invItem.setCalculatedAmount(qItem.getCalculatedAmount());
            invItem.setFinalAmount(qItem.getFinalAmount());
            invItem.setManualOverride(qItem.isManualOverride());

            for (QuotationItemMeasurement qm : qItem.getMeasurements()) {
                InvoiceItemMeasurement im = new InvoiceItemMeasurement();
                im.setInvoiceItem(invItem);
                im.setSortOrder(qm.getSortOrder());
                im.setLabel(qm.getLabel());
                im.setWidth(qm.getWidth());
                im.setHeight(qm.getHeight());
                im.setPieces(qm.getPieces());
                im.setAreaOrQty(qm.getAreaOrQty());
                invItem.getMeasurements().add(im);
            }
            invoice.getItems().add(invItem);
        }

        Invoice saved = invoiceRepository.save(invoice);
        String pdfPath = pdfService.generateAndStoreInvoicePdf(saved);
        saved.setPdfPath(pdfPath);
        invoiceRepository.save(saved);

        auditLogService.log(shopId, Role.SHOP_OWNER, ownerId,
                "INVOICE_CREATED", "Invoice", saved.getId(),
                "{\"invoiceNumber\":\"" + invoiceNumber + "\",\"quotationId\":" + quotationId + ",\"grandTotal\":" + saved.getGrandTotal() + "}");

        if (shop.isAutoSendWhatsapp() && whatsAppCloudService.isCloudReady()) {
            try {
                dispatchInvoiceWhatsApp(saved, shopId, ownerId);
            } catch (Exception ex) {
                log.warn("Auto WhatsApp dispatch skipped for invoice {}: {}", saved.getInvoiceNumber(), ex.getMessage());
            }
        }

        return toResponse(saved);
    }

    @Transactional
    public byte[] generatePdfBytes(Long id) {
        Long shopId = SecurityUtils.requireShopId();
        Invoice invoice = invoiceRepository.findByIdAndShopId(id, shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found"));
        byte[] bytes = pdfService.renderInvoicePdfBytes(invoice);
        if (!StringUtils.hasText(invoice.getPdfPath())) {
            invoice.setPdfPath(pdfService.storeInvoicePdfBytes(invoice, bytes));
            invoiceRepository.save(invoice);
        }
        return bytes;
    }

    @Transactional
    public InvoiceWhatsAppShareResponse shareViaWhatsApp(Long id) {
        Long shopId = SecurityUtils.requireShopId();
        Long ownerId = SecurityUtils.currentUser().getUserId();

        Invoice invoice = invoiceRepository.findByIdAndShopId(id, shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found"));

        return dispatchInvoiceWhatsApp(invoice, shopId, ownerId);
    }

    private InvoiceWhatsAppShareResponse dispatchInvoiceWhatsApp(Invoice invoice, Long shopId, Long ownerId) {
        String messageText = """
                Dear Customer,

                Thank you for choosing %s.

                Your invoice has been generated successfully.

                Invoice Number: %s
                Total Invoice Amount: %s
                Advance Paid: %s
                Pending Amount: %s

                Please find your invoice attached.

                Thank you!"""
                .formatted(
                        invoice.getShop().getShopName(),
                        invoice.getInvoiceNumber(),
                        formatInr(invoice.getGrandTotal()),
                        formatInr(invoice.getAdvancePayment()),
                        formatInr(invoice.getRemainingBalance())
                );

        byte[] pdfBytes = pdfService.renderInvoicePdfBytes(invoice);
        String filename = invoice.getInvoiceNumber().replaceAll("[^A-Za-z0-9_-]", "_") + ".pdf";
        WhatsAppDispatchResult dispatch = whatsAppCloudService.dispatchMessage(
                invoice.getShop(),
                invoice.getCustomer(),
                "INVOICE",
                invoice.getId(),
                invoice.getCustomer().getWhatsappNumber(),
                messageText,
                pdfBytes,
                filename
        );

        invoice.setWhatsappSentAt(dispatch.sentAt());
        invoiceRepository.save(invoice);

        auditLogService.log(shopId, Role.SHOP_OWNER, ownerId,
                "INVOICE_WHATSAPP_SHARED", "Invoice", invoice.getId(),
                "{\"channel\":\"" + dispatch.channel() + "\",\"status\":\"" + dispatch.status() + "\"}");

        return new InvoiceWhatsAppShareResponse(
                invoice.getInvoiceNumber(),
                dispatch.recipientNumber(),
                messageText,
                dispatch.whatsappUrl(),
                dispatch.channel(),
                dispatch.status(),
                dispatch.pdfAttached(),
                dispatch.externalMessageId(),
                dispatch.errorMessage(),
                dispatch.sentAt()
        );
    }

    @Transactional
    public InvoiceResponse markWorkCompleted(Long id) {
        Long shopId = SecurityUtils.requireShopId();
        Long ownerId = SecurityUtils.currentUser().getUserId();

        Invoice invoice = invoiceRepository.findByIdAndShopId(id, shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found"));

        if (!invoice.isWorkCompleted()) {
            invoice.setWorkCompleted(true);
            invoice.setWorkCompletedAt(Instant.now());
            if (!StringUtils.hasText(invoice.getFeedbackToken())) {
                invoice.setFeedbackToken(UUID.randomUUID().toString().replace("-", ""));
            }
            invoice.setFeedbackTokenExpiresAt(Instant.now().plus(feedbackExpiryDays, ChronoUnit.DAYS));
            invoiceRepository.save(invoice);

            auditLogService.log(shopId, Role.SHOP_OWNER, ownerId,
                    "WORK_COMPLETED", "Invoice", invoice.getId(), null);
        }

        return toResponse(invoice);
    }

    @Transactional
    public FeedbackWhatsAppShareResponse sendFeedbackLink(Long id) {
        Long shopId = SecurityUtils.requireShopId();
        Long ownerId = SecurityUtils.currentUser().getUserId();

        Invoice invoice = invoiceRepository.findByIdAndShopId(id, shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found"));

        // Business Rule (Section 12): Feedback request only after work completed AND invoice fully paid
        if (!invoice.isWorkCompleted()) {
            throw new BusinessException("Please mark the work as completed before requesting customer feedback.");
        }
        if (invoice.getPaymentStatus() != PaymentStatus.FULLY_PAID
                || invoice.getRemainingBalance().compareTo(BigDecimal.ZERO) != 0) {
            throw new BusinessException("Customer feedback link can only be sent after full payment is received.");
        }

        if (!StringUtils.hasText(invoice.getFeedbackToken())) {
            invoice.setFeedbackToken(UUID.randomUUID().toString().replace("-", ""));
        }
        invoice.setFeedbackTokenExpiresAt(Instant.now().plus(feedbackExpiryDays, ChronoUnit.DAYS));

        String feedbackUrl = buildFeedbackUrl(invoice.getFeedbackToken());
        String messageText = """
                Dear %s,

                Thank you for choosing %s! We hope you are delighted with the completed aluminium work for Invoice %s.

                Please take 30 seconds to rate our service & work quality:
                %s

                Your feedback helps us serve you better!"""
                .formatted(
                        invoice.getCustomer().getName(),
                        invoice.getShop().getShopName(),
                        invoice.getInvoiceNumber(),
                        feedbackUrl
                );

        WhatsAppDispatchResult dispatch = whatsAppCloudService.dispatchMessage(
                invoice.getShop(),
                invoice.getCustomer(),
                "FEEDBACK",
                invoice.getId(),
                invoice.getCustomer().getWhatsappNumber(),
                messageText,
                null,
                null
        );

        invoice.setFeedbackRequestedAt(dispatch.sentAt());
        invoiceRepository.save(invoice);

        auditLogService.log(shopId, Role.SHOP_OWNER, ownerId,
                "FEEDBACK_LINK_SENT", "Invoice", invoice.getId(),
                "{\"channel\":\"" + dispatch.channel() + "\",\"status\":\"" + dispatch.status() + "\"}");

        return new FeedbackWhatsAppShareResponse(
                invoice.getInvoiceNumber(),
                dispatch.recipientNumber(),
                feedbackUrl,
                messageText,
                dispatch.whatsappUrl(),
                dispatch.channel(),
                dispatch.status(),
                dispatch.externalMessageId(),
                dispatch.errorMessage(),
                dispatch.sentAt()
        );
    }

    public InvoiceSummaryResponse toSummary(Invoice i) {
        return new InvoiceSummaryResponse(
                i.getId(),
                i.getInvoiceNumber(),
                i.getInvoiceDate(),
                i.getDueDate(),
                i.getPaymentStatus(),
                i.getQuotation().getId(),
                i.getQuotation().getQuotationNumber(),
                i.getCustomer().getId(),
                i.getCustomer().getName(),
                i.getCustomer().getMobile(),
                i.getCustomer().getWhatsappNumber(),
                i.getCustomer().getSiteName(),
                i.getGrandTotal(),
                i.getAmountReceived(),
                i.getRemainingBalance(),
                i.getWhatsappSentAt(),
                i.getCreatedAt()
        );
    }

    private InvoiceResponse toResponse(Invoice i) {
        List<InvoiceItemResponse> itemResponses = i.getItems().stream()
                .map(item -> new InvoiceItemResponse(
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
                        item.getMeasurements().stream()
                                .map(m -> new QuotationMeasurementResponse(
                                        m.getId(),
                                        m.getSortOrder(),
                                        m.getLabel(),
                                        m.getWidth(),
                                        m.getHeight(),
                                        m.getPieces(),
                                        m.getAreaOrQty()
                                ))
                                .toList()
                ))
                .toList();

        return new InvoiceResponse(
                i.getId(),
                i.getInvoiceNumber(),
                i.getInvoiceDate(),
                i.getDueDate(),
                i.getPaymentStatus(),
                i.getQuotation().getId(),
                i.getQuotation().getQuotationNumber(),
                i.getShop().getShopName(),
                i.getShop().getTagline(),
                i.getShop().getAddress(),
                i.getShop().getMobile(),
                i.getCustomer().getId(),
                i.getCustomer().getName(),
                i.getCustomer().getMobile(),
                i.getCustomer().getWhatsappNumber(),
                i.getCustomer().getAddress(),
                i.getCustomer().getSiteName(),
                i.getSubtotal(),
                i.getDiscountAmount(),
                i.getAdditionalCharges(),
                i.getGrandTotal(),
                i.getAdvancePayment(),
                i.getAmountReceived(),
                i.getRemainingBalance(),
                i.isWorkCompleted(),
                i.getWorkCompletedAt(),
                StringUtils.hasText(i.getFeedbackToken()) ? buildFeedbackUrl(i.getFeedbackToken()) : null,
                i.getFeedbackRequestedAt(),
                i.getTermsAndConditions(),
                i.getNotes(),
                i.getWhatsappSentAt(),
                itemResponses,
                i.getCreatedAt(),
                i.getUpdatedAt()
        );
    }

    private String buildFeedbackUrl(String token) {
        return frontendBaseUrl + "/feedback/" + token;
    }

    private String formatInr(BigDecimal amount) {
        NumberFormat nf = NumberFormat.getCurrencyInstance(Locale.of("en", "IN"));
        return nf.format(amount);
    }
}
