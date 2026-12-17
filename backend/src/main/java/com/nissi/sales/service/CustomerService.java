package com.nissi.sales.service;

import com.nissi.sales.common.dto.PagedResponse;
import com.nissi.sales.common.enums.PaymentType;
import com.nissi.sales.common.enums.QuotationStatus;
import com.nissi.sales.common.exception.BusinessException;
import com.nissi.sales.common.exception.ResourceNotFoundException;
import com.nissi.sales.common.util.PhoneUtils;
import com.nissi.sales.dto.customer.CustomerDtos.*;
import com.nissi.sales.dto.feedback.FeedbackDtos.FeedbackItemResponse;
import com.nissi.sales.dto.invoice.InvoiceDtos.InvoiceSummaryResponse;
import com.nissi.sales.dto.payment.PaymentDtos.PaymentResponse;
import com.nissi.sales.dto.quotation.QuotationDtos.QuotationSummaryResponse;
import com.nissi.sales.entity.Customer;
import com.nissi.sales.entity.CustomerFeedback;
import com.nissi.sales.entity.Invoice;
import com.nissi.sales.entity.Payment;
import com.nissi.sales.entity.Quotation;
import com.nissi.sales.entity.Shop;
import com.nissi.sales.repository.CustomerFeedbackRepository;
import com.nissi.sales.repository.CustomerRepository;
import com.nissi.sales.repository.InvoiceRepository;
import com.nissi.sales.repository.PaymentRepository;
import com.nissi.sales.repository.QuotationRepository;
import com.nissi.sales.repository.ShopRepository;
import com.nissi.sales.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final ShopRepository shopRepository;
    private final QuotationRepository quotationRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final CustomerFeedbackRepository feedbackRepository;
    private final InvoiceService invoiceService;
    private final PaymentService paymentService;
    private final FeedbackService feedbackService;

    public CustomerService(CustomerRepository customerRepository,
                           ShopRepository shopRepository,
                           QuotationRepository quotationRepository,
                           InvoiceRepository invoiceRepository,
                           PaymentRepository paymentRepository,
                           CustomerFeedbackRepository feedbackRepository,
                           InvoiceService invoiceService,
                           PaymentService paymentService,
                           FeedbackService feedbackService) {
        this.customerRepository = customerRepository;
        this.shopRepository = shopRepository;
        this.quotationRepository = quotationRepository;
        this.invoiceRepository = invoiceRepository;
        this.paymentRepository = paymentRepository;
        this.feedbackRepository = feedbackRepository;
        this.invoiceService = invoiceService;
        this.paymentService = paymentService;
        this.feedbackService = feedbackService;
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> search(String query) {
        Long shopId = SecurityUtils.requireShopId();
        List<Customer> customers = StringUtils.hasText(query)
                ? customerRepository.searchByShopId(shopId, query.trim())
                : customerRepository.findByShopIdOrderByCreatedAtDesc(shopId);

        return mapWithQuoteCounts(customers, shopId);
    }

    @Transactional(readOnly = true)
    public PagedResponse<CustomerResponse> searchPaged(String query, int page, int size) {
        Long shopId = SecurityUtils.requireShopId();
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        Pageable pageable = PageRequest.of(
                safePage,
                safeSize,
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"))
        );

        Page<Customer> customerPage = StringUtils.hasText(query)
                ? customerRepository.searchByShopId(shopId, query.trim(), pageable)
                : customerRepository.findByShopId(shopId, pageable);

        List<CustomerResponse> mapped = mapWithQuoteCounts(customerPage.getContent(), shopId);
        return new PagedResponse<>(
                mapped,
                customerPage.getNumber(),
                customerPage.getSize(),
                customerPage.getTotalElements(),
                customerPage.getTotalPages(),
                customerPage.hasNext(),
                customerPage.hasPrevious()
        );
    }

    private List<CustomerResponse> mapWithQuoteCounts(List<Customer> customers, Long shopId) {
        if (customers.isEmpty()) {
            return List.of();
        }
        List<Long> customerIds = customers.stream().map(Customer::getId).toList();
        Map<Long, Long> quoteCounts = new HashMap<>();
        for (Object[] row : quotationRepository.countByShopIdAndCustomerIds(shopId, customerIds)) {
            quoteCounts.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
        }
        return customers.stream()
                .map(c -> toResponse(c, shopId, quoteCounts.getOrDefault(c.getId(), 0L)))
                .toList();
    }

    @Transactional
    public CustomerResponse create(CustomerRequest req) {
        Long shopId = SecurityUtils.requireShopId();
        String mobile = PhoneUtils.normalizeIndianMobile(req.mobile());
        String whatsapp = StringUtils.hasText(req.whatsappNumber())
                ? PhoneUtils.normalizeIndianMobile(req.whatsappNumber())
                : mobile;

        if (customerRepository.existsByShopIdAndMobile(shopId, mobile)) {
            throw new BusinessException("Customer with mobile number " + mobile + " already exists.");
        }

        Shop shop = shopRepository.findById(shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found"));

        Customer customer = new Customer();
        customer.setShop(shop);
        applyFields(customer, req, mobile, whatsapp);
        Customer saved = customerRepository.save(customer);
        return toResponse(saved, shopId);
    }

    @Transactional
    public CustomerResponse update(Long customerId, CustomerRequest req) {
        Long shopId = SecurityUtils.requireShopId();
        Customer customer = customerRepository.findByIdAndShopId(customerId, shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));

        String mobile = PhoneUtils.normalizeIndianMobile(req.mobile());
        String whatsapp = StringUtils.hasText(req.whatsappNumber())
                ? PhoneUtils.normalizeIndianMobile(req.whatsappNumber())
                : mobile;

        if (customerRepository.existsByShopIdAndMobileAndIdNot(shopId, mobile, customerId)) {
            throw new BusinessException("Another customer already uses mobile number " + mobile);
        }

        applyFields(customer, req, mobile, whatsapp);
        Customer saved = customerRepository.save(customer);
        return toResponse(saved, shopId);
    }

    @Transactional(readOnly = true)
    public CustomerHistoryResponse getHistory(Long customerId) {
        Long shopId = SecurityUtils.requireShopId();
        Customer customer = customerRepository.findByIdAndShopId(customerId, shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));

        List<Quotation> quotations = quotationRepository.findByShopIdAndCustomerIdOrderByCreatedAtDesc(shopId, customerId);

        long accepted = quotations.stream().filter(q -> q.getStatus() == QuotationStatus.ACCEPTED).count();
        long rejected = quotations.stream().filter(q -> q.getStatus() == QuotationStatus.REJECTED).count();
        long pending = quotations.stream().filter(q -> q.getStatus() == QuotationStatus.DRAFT || q.getStatus() == QuotationStatus.SENT).count();
        BigDecimal acceptedAmount = quotations.stream()
                .filter(q -> q.getStatus() == QuotationStatus.ACCEPTED)
                .map(Quotation::getGrandTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<QuotationSummaryResponse> summaries = quotations.stream().map(q -> new QuotationSummaryResponse(
                q.getId(),
                q.getQuotationNumber(),
                q.getQuotationDate(),
                q.getValidUntil(),
                q.getStatus(),
                customer.getId(),
                customer.getName(),
                customer.getMobile(),
                customer.getWhatsappNumber(),
                customer.getSiteName(),
                q.getGrandTotal(),
                q.getWhatsappSentAt(),
                q.getRespondedAt(),
                q.getRejectionReason(),
                q.getCreatedAt()
        )).toList();

        List<Invoice> invoices = invoiceRepository.findByShopIdAndCustomerIdOrderByCreatedAtDesc(shopId, customerId);
        BigDecimal totalInvoicedAmount = invoices.stream()
                .map(Invoice::getGrandTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalPendingAmount = invoices.stream()
                .map(Invoice::getRemainingBalance)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        List<InvoiceSummaryResponse> invoiceSummaries = invoices.stream()
                .map(invoiceService::toSummary)
                .toList();

        List<Payment> payments = paymentRepository.findByShopIdAndCustomerIdOrderByPaymentDateDescIdDesc(shopId, customerId);
        BigDecimal totalAdvancePayments = payments.stream()
                .filter(p -> p.getPaymentType() == PaymentType.ADVANCE)
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalAmountReceived = payments.stream()
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        List<PaymentResponse> paymentResponses = payments.stream()
                .map(paymentService::toResponse)
                .toList();

        List<CustomerFeedback> feedbacks = feedbackRepository.findByShopIdAndCustomerId(shopId, customerId);
        List<FeedbackItemResponse> feedbackResponses = feedbacks.stream()
                .map(feedbackService::toItem)
                .toList();

        return new CustomerHistoryResponse(
                toResponse(customer, shopId, quotations.size()),
                quotations.size(),
                accepted,
                rejected,
                pending,
                acceptedAmount,
                invoices.size(),
                totalInvoicedAmount,
                totalAdvancePayments,
                totalAmountReceived,
                totalPendingAmount,
                summaries,
                invoiceSummaries,
                paymentResponses,
                feedbackResponses
        );
    }

    private void applyFields(Customer customer, CustomerRequest req, String mobile, String whatsapp) {
        customer.setName(req.name().trim());
        customer.setMobile(mobile);
        customer.setWhatsappNumber(whatsapp);
        customer.setEmail(StringUtils.hasText(req.email()) ? req.email().trim() : null);
        customer.setAddress(StringUtils.hasText(req.address()) ? req.address().trim() : null);
        customer.setSiteName(StringUtils.hasText(req.siteName()) ? req.siteName().trim() : null);
        customer.setNotes(StringUtils.hasText(req.notes()) ? req.notes().trim() : null);
    }

    private CustomerResponse toResponse(Customer c, Long shopId) {
        long count = quotationRepository.findByShopIdAndCustomerIdOrderByCreatedAtDesc(shopId, c.getId()).size();
        return toResponse(c, shopId, count);
    }

    private CustomerResponse toResponse(Customer c, Long shopId, long quoteCount) {
        return new CustomerResponse(
                c.getId(),
                c.getName(),
                c.getMobile(),
                c.getWhatsappNumber(),
                c.getEmail(),
                c.getAddress(),
                c.getSiteName(),
                c.getNotes(),
                quoteCount,
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }
}
