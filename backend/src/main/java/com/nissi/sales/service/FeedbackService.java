package com.nissi.sales.service;

import com.nissi.sales.common.enums.PaymentStatus;
import com.nissi.sales.common.enums.Role;
import com.nissi.sales.common.exception.BusinessException;
import com.nissi.sales.common.exception.ResourceNotFoundException;
import com.nissi.sales.dto.feedback.FeedbackDtos.*;
import com.nissi.sales.entity.CustomerFeedback;
import com.nissi.sales.entity.Invoice;
import com.nissi.sales.entity.InvoiceItem;
import com.nissi.sales.repository.CustomerFeedbackRepository;
import com.nissi.sales.repository.InvoiceRepository;
import com.nissi.sales.security.SecurityUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

@Service
public class FeedbackService {

    private final CustomerFeedbackRepository feedbackRepository;
    private final InvoiceRepository invoiceRepository;
    private final AuditLogService auditLogService;

    public FeedbackService(CustomerFeedbackRepository feedbackRepository,
                           InvoiceRepository invoiceRepository,
                           AuditLogService auditLogService) {
        this.feedbackRepository = feedbackRepository;
        this.invoiceRepository = invoiceRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public FeedbackSummaryResponse listShopFeedbacks() {
        Long shopId = SecurityUtils.requireShopId();
        List<CustomerFeedback> list = feedbackRepository.findByShopIdWithDetails(shopId);

        double avgOverall = round1(list.stream().mapToInt(CustomerFeedback::getOverallRating).average().orElse(0));
        double avgService = round1(list.stream().mapToInt(CustomerFeedback::getServiceQuality).average().orElse(0));
        double avgWork = round1(list.stream().mapToInt(CustomerFeedback::getWorkQuality).average().orElse(0));
        double avgTimeliness = round1(list.stream().mapToInt(CustomerFeedback::getTimeliness).average().orElse(0));

        return new FeedbackSummaryResponse(
                list.size(),
                avgOverall,
                avgService,
                avgWork,
                avgTimeliness,
                list.stream().map(this::toItem).toList()
        );
    }

    @Transactional
    public FeedbackItemResponse allowResubmission(Long feedbackId) {
        Long shopId = SecurityUtils.requireShopId();
        Long ownerId = SecurityUtils.currentUser().getUserId();

        CustomerFeedback fb = feedbackRepository.findByIdAndShopId(feedbackId, shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Feedback not found"));
        fb.setResubmissionAllowed(true);
        CustomerFeedback saved = feedbackRepository.save(fb);

        auditLogService.log(shopId, Role.SHOP_OWNER, ownerId,
                "FEEDBACK_RESUBMIT_ALLOWED", "CustomerFeedback", saved.getId(), null);

        return toItem(saved);
    }

    @Transactional(readOnly = true)
    public PublicFeedbackPageResponse getPublicFeedbackPage(String token) {
        Invoice invoice = invoiceRepository.findByFeedbackToken(token)
                .orElseThrow(() -> new ResourceNotFoundException("Feedback link is invalid"));

        boolean expired = invoice.getFeedbackTokenExpiresAt() != null
                && invoice.getFeedbackTokenExpiresAt().isBefore(Instant.now());
        boolean eligible = invoice.isWorkCompleted()
                && invoice.getPaymentStatus() == PaymentStatus.FULLY_PAID
                && invoice.getRemainingBalance().compareTo(BigDecimal.ZERO) == 0;

        CustomerFeedback existing = feedbackRepository.findByInvoiceId(invoice.getId()).orElse(null);

        return new PublicFeedbackPageResponse(
                invoice.getShop().getShopName(),
                invoice.getShop().getTagline(),
                invoice.getShop().getMobile(),
                invoice.getCustomer().getName(),
                invoice.getCustomer().getSiteName(),
                invoice.getInvoiceNumber(),
                invoice.getInvoiceDate(),
                invoice.getItems().stream().map(InvoiceItem::getDescription).toList(),
                expired,
                eligible,
                existing != null,
                existing != null && existing.isResubmissionAllowed(),
                existing != null ? toItem(existing) : null
        );
    }

    @Transactional
    public PublicFeedbackPageResponse submitPublicFeedback(String token, SubmitFeedbackRequest req) {
        Invoice invoice = invoiceRepository.findByFeedbackToken(token)
                .orElseThrow(() -> new ResourceNotFoundException("Feedback link is invalid"));

        if (invoice.getFeedbackTokenExpiresAt() != null
                && invoice.getFeedbackTokenExpiresAt().isBefore(Instant.now())) {
            throw new BusinessException("This feedback link has expired.");
        }

        if (!invoice.isWorkCompleted()
                || invoice.getPaymentStatus() != PaymentStatus.FULLY_PAID
                || invoice.getRemainingBalance().compareTo(BigDecimal.ZERO) != 0) {
            throw new BusinessException("Feedback can only be submitted after work completion and full payment.");
        }

        CustomerFeedback fb = feedbackRepository.findByInvoiceId(invoice.getId()).orElse(null);
        if (fb != null && !fb.isResubmissionAllowed()) {
            throw new BusinessException("Feedback has already been submitted for this invoice.");
        }

        if (fb == null) {
            fb = new CustomerFeedback();
            fb.setShop(invoice.getShop());
            fb.setCustomer(invoice.getCustomer());
            fb.setInvoice(invoice);
        }

        fb.setOverallRating(req.overallRating());
        fb.setServiceQuality(req.serviceQuality());
        fb.setWorkQuality(req.workQuality());
        fb.setTimeliness(req.timeliness());
        fb.setComments(StringUtils.hasText(req.comments()) ? req.comments().trim() : null);
        fb.setResubmissionAllowed(false);
        fb.setSubmittedAt(Instant.now());

        CustomerFeedback saved = feedbackRepository.save(fb);

        auditLogService.log(invoice.getShop().getId(), null, 0L,
                "CUSTOMER_FEEDBACK_SUBMITTED", "CustomerFeedback", saved.getId(),
                "{\"invoiceNumber\":\"" + invoice.getInvoiceNumber() + "\",\"overallRating\":" + saved.getOverallRating() + "}");

        return getPublicFeedbackPage(token);
    }

    public FeedbackItemResponse toItem(CustomerFeedback f) {
        return new FeedbackItemResponse(
                f.getId(),
                f.getCustomer().getId(),
                f.getCustomer().getName(),
                f.getCustomer().getMobile(),
                f.getCustomer().getSiteName(),
                f.getInvoice().getId(),
                f.getInvoice().getInvoiceNumber(),
                f.getInvoice().getInvoiceDate(),
                f.getOverallRating(),
                f.getServiceQuality(),
                f.getWorkQuality(),
                f.getTimeliness(),
                f.getComments(),
                f.isResubmissionAllowed(),
                f.getSubmittedAt()
        );
    }

    private double round1(double val) {
        return Math.round(val * 10.0) / 10.0;
    }
}
