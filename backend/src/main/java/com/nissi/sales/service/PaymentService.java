package com.nissi.sales.service;

import com.nissi.sales.common.dto.PagedResponse;
import com.nissi.sales.common.enums.*;
import com.nissi.sales.common.exception.BusinessException;
import com.nissi.sales.common.exception.ResourceNotFoundException;
import com.nissi.sales.dto.invoice.InvoiceDtos.InvoiceSummaryResponse;
import com.nissi.sales.dto.payment.PaymentDtos.*;
import com.nissi.sales.dto.whatsapp.WhatsAppDtos.WhatsAppDispatchResult;
import com.nissi.sales.entity.*;
import com.nissi.sales.repository.*;
import com.nissi.sales.security.SecurityUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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
import java.util.*;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final PaymentRepository paymentRepository;
    private final PaymentReceiptRepository receiptRepository;
    private final InvoiceRepository invoiceRepository;
    private final ShopRepository shopRepository;
    private final WhatsAppCloudService whatsAppCloudService;
    private final InvoiceService invoiceService;
    private final PdfService pdfService;
    private final AuditLogService auditLogService;

    public PaymentService(PaymentRepository paymentRepository,
                          PaymentReceiptRepository receiptRepository,
                          InvoiceRepository invoiceRepository,
                          ShopRepository shopRepository,
                          WhatsAppCloudService whatsAppCloudService,
                          InvoiceService invoiceService,
                          PdfService pdfService,
                          AuditLogService auditLogService) {
        this.paymentRepository = paymentRepository;
        this.receiptRepository = receiptRepository;
        this.invoiceRepository = invoiceRepository;
        this.shopRepository = shopRepository;
        this.whatsAppCloudService = whatsAppCloudService;
        this.invoiceService = invoiceService;
        this.pdfService = pdfService;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> list(PaymentType type, PaymentMode mode, LocalDate fromDate, LocalDate toDate, String q) {
        Long shopId = SecurityUtils.requireShopId();
        return paymentRepository.searchByShop(shopId, type, mode, fromDate, toDate, q).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PagedResponse<PaymentResponse> listPaged(PaymentType type,
                                                   PaymentMode mode,
                                                   LocalDate fromDate,
                                                   LocalDate toDate,
                                                   String q,
                                                   int page,
                                                   int size) {
        Long shopId = SecurityUtils.requireShopId();
        Pageable pageable = PageRequest.of(
                Math.max(0, page),
                Math.min(Math.max(1, size), 100),
                Sort.by(Sort.Order.desc("paymentDate"), Sort.Order.desc("id"))
        );
        Page<Payment> result = paymentRepository.searchByShop(shopId, type, mode, fromDate, toDate, q, pageable);
        return PagedResponse.from(result, this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> listByInvoice(Long invoiceId) {
        Long shopId = SecurityUtils.requireShopId();
        invoiceRepository.findByIdAndShopId(invoiceId, shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found"));
        return paymentRepository.findByShopIdAndInvoiceIdOrderByPaymentDateAscIdAsc(shopId, invoiceId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public PaymentResponse recordPayment(RecordPaymentRequest req) {
        Long shopId = SecurityUtils.requireShopId();
        Long ownerId = SecurityUtils.currentUser().getUserId();

        Invoice invoice = invoiceRepository.findByIdAndShopIdForUpdate(req.invoiceId(), shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found"));

        if (invoice.getPaymentStatus() == PaymentStatus.FULLY_PAID
                || invoice.getRemainingBalance().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("Invoice " + invoice.getInvoiceNumber() + " is already fully paid.");
        }

        BigDecimal paymentAmount = req.amount().setScale(2, RoundingMode.HALF_UP);
        if (paymentAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("Payment amount must be greater than zero.");
        }

        if (paymentAmount.compareTo(invoice.getRemainingBalance()) > 0) {
            throw new BusinessException("Payment amount (" + formatInr(paymentAmount)
                    + ") exceeds remaining balance (" + formatInr(invoice.getRemainingBalance()) + ").");
        }

        String refNo = StringUtils.hasText(req.referenceNumber()) ? req.referenceNumber().trim() : null;
        if (refNo != null && paymentRepository.existsByShopIdAndReferenceNumberIgnoreCase(shopId, refNo)) {
            throw new BusinessException("Duplicate payment prevented: transaction reference '" + refNo + "' already exists.");
        }

        Shop shop = shopRepository.findById(shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found"));
        long seq = shop.getNextReceiptSeq();
        shop.setNextReceiptSeq(seq + 1);
        shopRepository.save(shop);

        String paymentNumber = String.format("PAY-%03d", seq);
        String receiptNumber = String.format("%s-%03d", shop.getReceiptPrefix(), seq);

        Payment payment = new Payment();
        payment.setShop(shop);
        payment.setInvoice(invoice);
        payment.setCustomer(invoice.getCustomer());
        payment.setPaymentNumber(paymentNumber);
        payment.setPaymentDate(req.paymentDate());
        payment.setPaymentType(req.paymentType());
        payment.setPaymentMode(req.paymentMode());
        payment.setAmount(paymentAmount);
        payment.setReferenceNumber(refNo);
        payment.setNotes(StringUtils.hasText(req.notes()) ? req.notes().trim() : null);

        Payment savedPayment = paymentRepository.save(payment);

        // Recalculate authoritative totals from stored transactions
        BigDecimal totalReceived = paymentRepository.sumAmountByInvoiceId(invoice.getId())
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal advancePaid = paymentRepository.sumAdvanceByInvoiceId(invoice.getId())
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal remaining = invoice.getGrandTotal().subtract(totalReceived)
                .setScale(2, RoundingMode.HALF_UP);

        if (remaining.compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessException("Calculated remaining balance cannot be negative.");
        }

        invoice.setAdvancePayment(advancePaid);
        invoice.setAmountReceived(totalReceived);
        invoice.setRemainingBalance(remaining);

        // Rule: Never mark an invoice as paid unless recorded payments equal invoice grand total
        if (totalReceived.compareTo(invoice.getGrandTotal()) == 0 && remaining.compareTo(BigDecimal.ZERO) == 0) {
            invoice.setPaymentStatus(PaymentStatus.FULLY_PAID);
        } else if (totalReceived.compareTo(BigDecimal.ZERO) > 0) {
            invoice.setPaymentStatus(PaymentStatus.PARTIALLY_PAID);
        } else {
            invoice.setPaymentStatus(PaymentStatus.UNPAID);
        }
        invoiceRepository.save(invoice);

        // Issue receipt record and PDF
        PaymentReceipt receipt = new PaymentReceipt();
        receipt.setShop(shop);
        receipt.setPayment(savedPayment);
        receipt.setReceiptNumber(receiptNumber);
        receipt.setIssuedAt(Instant.now());
        PaymentReceipt savedReceipt = receiptRepository.save(receipt);

        String pdfPath = pdfService.generateAndStoreReceiptPdf(savedReceipt);
        savedReceipt.setPdfPath(pdfPath);
        receiptRepository.save(savedReceipt);

        auditLogService.log(shopId, Role.SHOP_OWNER, ownerId,
                "PAYMENT_RECORDED", "Payment", savedPayment.getId(),
                "{\"paymentNumber\":\"" + paymentNumber + "\",\"invoiceNumber\":\"" + invoice.getInvoiceNumber()
                        + "\",\"amount\":" + paymentAmount + ",\"remainingBalance\":" + remaining + "}");

        if (shop.isAutoSendWhatsapp() && whatsAppCloudService.isCloudReady()) {
            try {
                dispatchPaymentWhatsApp(savedPayment, savedReceipt, shopId, ownerId);
            } catch (Exception ex) {
                log.warn("Auto WhatsApp dispatch skipped for payment {}: {}", paymentNumber, ex.getMessage());
            }
        }

        return toResponse(savedPayment, savedReceipt);
    }

    @Transactional
    public byte[] generateReceiptPdfBytes(Long paymentId) {
        Long shopId = SecurityUtils.requireShopId();
        PaymentReceipt receipt = receiptRepository.findByPaymentIdAndShopId(paymentId, shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment receipt not found"));
        byte[] bytes = pdfService.renderPaymentReceiptPdfBytes(receipt);
        if (!StringUtils.hasText(receipt.getPdfPath())) {
            receipt.setPdfPath(pdfService.storeReceiptPdfBytes(receipt, bytes));
            receiptRepository.save(receipt);
        }
        return bytes;
    }

    @Transactional
    public PaymentWhatsAppShareResponse sharePaymentViaWhatsApp(Long paymentId) {
        Long shopId = SecurityUtils.requireShopId();
        Long ownerId = SecurityUtils.currentUser().getUserId();

        Payment payment = paymentRepository.findByIdAndShopId(paymentId, shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));
        PaymentReceipt receipt = receiptRepository.findByPaymentIdAndShopId(paymentId, shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment receipt not found"));

        return dispatchPaymentWhatsApp(payment, receipt, shopId, ownerId);
    }

    private PaymentWhatsAppShareResponse dispatchPaymentWhatsApp(Payment payment,
                                                                 PaymentReceipt receipt,
                                                                 Long shopId,
                                                                 Long ownerId) {
        Invoice invoice = payment.getInvoice();
        boolean finalSettlement = invoice.getPaymentStatus() == PaymentStatus.FULLY_PAID
                && invoice.getRemainingBalance().compareTo(BigDecimal.ZERO) == 0;

        String messageText;
        if (finalSettlement) {
            messageText = """
                    Dear Customer,

                    We have received your final payment of %s. Your invoice is now FULLY PAID & SETTLED!

                    Receipt Number: %s
                    Invoice Number: %s
                    Total Invoice Amount: %s
                    Total Amount Received: %s
                    Remaining Balance: ₹0.00

                    Thank you for choosing %s!"""
                    .formatted(
                            formatInr(payment.getAmount()),
                            receipt.getReceiptNumber(),
                            invoice.getInvoiceNumber(),
                            formatInr(invoice.getGrandTotal()),
                            formatInr(invoice.getAmountReceived()),
                            payment.getShop().getShopName()
                    );
        } else {
            messageText = """
                    Dear Customer,

                    We have successfully received your payment of %s.

                    Receipt Number: %s
                    Invoice Number: %s
                    Total Invoice Amount: %s
                    Total Amount Received: %s
                    Remaining Balance: %s

                    Thank you for your payment.
                    - %s"""
                    .formatted(
                            formatInr(payment.getAmount()),
                            receipt.getReceiptNumber(),
                            invoice.getInvoiceNumber(),
                            formatInr(invoice.getGrandTotal()),
                            formatInr(invoice.getAmountReceived()),
                            formatInr(invoice.getRemainingBalance()),
                            payment.getShop().getShopName()
                    );
        }

        byte[] pdfBytes = pdfService.renderPaymentReceiptPdfBytes(receipt);
        String filename = receipt.getReceiptNumber().replaceAll("[^A-Za-z0-9_-]", "_") + ".pdf";
        WhatsAppDispatchResult dispatch = whatsAppCloudService.dispatchMessage(
                payment.getShop(),
                payment.getCustomer(),
                "PAYMENT",
                payment.getId(),
                payment.getCustomer().getWhatsappNumber(),
                messageText,
                pdfBytes,
                filename
        );

        payment.setWhatsappSentAt(dispatch.sentAt());
        paymentRepository.save(payment);

        auditLogService.log(shopId, Role.SHOP_OWNER, ownerId,
                "PAYMENT_WHATSAPP_SHARED", "Payment", payment.getId(),
                "{\"channel\":\"" + dispatch.channel() + "\",\"status\":\"" + dispatch.status() + "\"}");

        return new PaymentWhatsAppShareResponse(
                payment.getPaymentNumber(),
                receipt.getReceiptNumber(),
                invoice.getInvoiceNumber(),
                dispatch.recipientNumber(),
                messageText,
                dispatch.whatsappUrl(),
                finalSettlement,
                dispatch.channel(),
                dispatch.status(),
                dispatch.pdfAttached(),
                dispatch.externalMessageId(),
                dispatch.errorMessage(),
                dispatch.sentAt()
        );
    }

    @Transactional(readOnly = true)
    public OutstandingSummaryResponse getOutstandingSummary() {
        Long shopId = SecurityUtils.requireShopId();
        List<Invoice> pendingInvoices = invoiceRepository.findOutstandingByShopId(shopId);

        Map<Long, List<Invoice>> byCustomer = new LinkedHashMap<>();
        BigDecimal totalOutstanding = BigDecimal.ZERO;
        for (Invoice inv : pendingInvoices) {
            totalOutstanding = totalOutstanding.add(inv.getRemainingBalance());
            byCustomer.computeIfAbsent(inv.getCustomer().getId(), k -> new ArrayList<>()).add(inv);
        }

        List<OutstandingCustomerSummary> customerSummaries = new ArrayList<>();
        for (List<Invoice> custInvoices : byCustomer.values()) {
            Customer c = custInvoices.get(0).getCustomer();
            BigDecimal invoiced = custInvoices.stream()
                    .map(Invoice::getGrandTotal)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal received = custInvoices.stream()
                    .map(Invoice::getAmountReceived)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal pending = custInvoices.stream()
                    .map(Invoice::getRemainingBalance)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            List<InvoiceSummaryResponse> invSummaries = custInvoices.stream()
                    .map(invoiceService::toSummary)
                    .toList();

            customerSummaries.add(new OutstandingCustomerSummary(
                    c.getId(),
                    c.getName(),
                    c.getMobile(),
                    c.getWhatsappNumber(),
                    c.getSiteName(),
                    custInvoices.size(),
                    invoiced,
                    received,
                    pending,
                    invSummaries
            ));
        }

        return new OutstandingSummaryResponse(
                pendingInvoices.size(),
                totalOutstanding,
                customerSummaries
        );
    }

    public PaymentResponse toResponse(Payment p) {
        PaymentReceipt receipt = receiptRepository.findByPaymentIdAndShopId(p.getId(), p.getShop().getId()).orElse(null);
        return toResponse(p, receipt);
    }

    private PaymentResponse toResponse(Payment p, PaymentReceipt receipt) {
        Invoice inv = p.getInvoice();
        Customer c = p.getCustomer();
        return new PaymentResponse(
                p.getId(),
                p.getPaymentNumber(),
                receipt != null ? receipt.getReceiptNumber() : p.getPaymentNumber(),
                p.getPaymentDate(),
                p.getPaymentType(),
                p.getPaymentMode(),
                p.getAmount(),
                p.getReferenceNumber(),
                p.getNotes(),
                inv.getId(),
                inv.getInvoiceNumber(),
                inv.getGrandTotal(),
                inv.getAmountReceived(),
                inv.getRemainingBalance(),
                inv.getPaymentStatus(),
                c.getId(),
                c.getName(),
                c.getMobile(),
                c.getWhatsappNumber(),
                c.getSiteName(),
                p.getWhatsappSentAt(),
                p.getCreatedAt()
        );
    }

    private String formatInr(BigDecimal amount) {
        NumberFormat nf = NumberFormat.getCurrencyInstance(Locale.of("en", "IN"));
        return nf.format(amount);
    }
}
