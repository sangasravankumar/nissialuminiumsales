package com.nissi.sales.service;

import com.nissi.sales.common.enums.PaymentStatus;
import com.nissi.sales.common.enums.QuotationStatus;
import com.nissi.sales.common.exception.ResourceNotFoundException;
import com.nissi.sales.dto.dashboard.ShopDashboardResponse;
import com.nissi.sales.dto.quotation.QuotationDtos.QuotationSummaryResponse;
import com.nissi.sales.entity.Quotation;
import com.nissi.sales.entity.Shop;
import com.nissi.sales.repository.CustomerRepository;
import com.nissi.sales.repository.InvoiceRepository;
import com.nissi.sales.repository.PaymentRepository;
import com.nissi.sales.repository.QuotationRepository;
import com.nissi.sales.repository.ShopRepository;
import com.nissi.sales.security.SecurityUtils;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.List;

@Service
public class ShopDashboardService {

    private final ShopRepository shopRepository;
    private final CustomerRepository customerRepository;
    private final QuotationRepository quotationRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;

    public ShopDashboardService(ShopRepository shopRepository,
                                CustomerRepository customerRepository,
                                QuotationRepository quotationRepository,
                                InvoiceRepository invoiceRepository,
                                PaymentRepository paymentRepository) {
        this.shopRepository = shopRepository;
        this.customerRepository = customerRepository;
        this.quotationRepository = quotationRepository;
        this.invoiceRepository = invoiceRepository;
        this.paymentRepository = paymentRepository;
    }

    @Transactional(readOnly = true)
    public ShopDashboardResponse getDashboard(String range, LocalDate customFrom, LocalDate customTo) {
        Long shopId = SecurityUtils.requireShopId();
        Shop shop = shopRepository.findById(shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found"));

        LocalDate today = LocalDate.now();
        LocalDate fromDate = null;
        LocalDate toDate = null;

        String normalizedRange = range == null ? "MONTH" : range.trim().toUpperCase();
        switch (normalizedRange) {
            case "TODAY" -> {
                fromDate = today;
                toDate = today;
            }
            case "WEEK" -> {
                fromDate = today.with(DayOfWeek.MONDAY);
                toDate = today;
            }
            case "MONTH" -> {
                fromDate = today.withDayOfMonth(1);
                toDate = today;
            }
            case "CUSTOM" -> {
                fromDate = customFrom;
                toDate = customTo;
            }
            case "ALL" -> {
                fromDate = null;
                toDate = null;
            }
            default -> {
                fromDate = today.withDayOfMonth(1);
                toDate = today;
            }
        }

        long totalCustomers = customerRepository.countByShopId(shopId);
        long totalQuotations = quotationRepository.countByShopAndDateRange(shopId, fromDate, toDate);
        long acceptedQuotations = quotationRepository.countByShopStatusAndDateRange(shopId, QuotationStatus.ACCEPTED, fromDate, toDate);
        long rejectedQuotations = quotationRepository.countByShopStatusAndDateRange(shopId, QuotationStatus.REJECTED, fromDate, toDate);
        long pendingQuotations = quotationRepository.countByShopStatusAndDateRange(shopId, QuotationStatus.DRAFT, fromDate, toDate)
                + quotationRepository.countByShopStatusAndDateRange(shopId, QuotationStatus.SENT, fromDate, toDate);

        BigDecimal acceptedSales = quotationRepository.sumAcceptedAmountByShopAndDateRange(shopId, fromDate, toDate);
        if (acceptedSales == null) {
            acceptedSales = BigDecimal.ZERO;
        }

        long totalInvoices = invoiceRepository.countByShopAndDateRange(shopId, fromDate, toDate);
        long fullyPaidInvoices = invoiceRepository.countByShopStatusAndDateRange(shopId, PaymentStatus.FULLY_PAID, fromDate, toDate);
        BigDecimal invoicedSales = invoiceRepository.sumSalesByShopAndDateRange(shopId, fromDate, toDate);
        BigDecimal amountReceived = invoiceRepository.sumReceivedByShopAndDateRange(shopId, fromDate, toDate);
        BigDecimal advancePayments = paymentRepository.sumAdvanceByShopAndDateRange(shopId, fromDate, toDate);
        BigDecimal pendingPayments = invoiceRepository.sumPendingByShopAndDateRange(shopId, fromDate, toDate);

        BigDecimal displaySales = (invoicedSales != null && invoicedSales.signum() > 0) ? invoicedSales : acceptedSales;

        List<QuotationSummaryResponse> recentQuotations = quotationRepository
                .searchByShop(
                        shopId,
                        null,
                        fromDate,
                        toDate,
                        null,
                        PageRequest.of(0, 8, Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id")))
                )
                .getContent()
                .stream()
                .map(this::toSummary)
                .toList();

        return new ShopDashboardResponse(
                shop.getShopName(),
                fromDate,
                toDate,
                totalCustomers,
                totalQuotations,
                acceptedQuotations,
                rejectedQuotations,
                pendingQuotations,
                totalInvoices,
                displaySales,
                amountReceived != null ? amountReceived : BigDecimal.ZERO,
                advancePayments != null ? advancePayments : BigDecimal.ZERO,
                pendingPayments != null ? pendingPayments : BigDecimal.ZERO,
                fullyPaidInvoices,
                recentQuotations
        );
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
}
