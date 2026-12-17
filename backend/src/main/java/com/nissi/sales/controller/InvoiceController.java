package com.nissi.sales.controller;

import com.nissi.sales.common.dto.ApiResponse;
import com.nissi.sales.common.dto.PagedResponse;
import com.nissi.sales.common.enums.PaymentStatus;
import com.nissi.sales.dto.invoice.InvoiceDtos.*;
import com.nissi.sales.service.InvoiceService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/shop/invoices")
public class InvoiceController {

    private final InvoiceService invoiceService;

    public InvoiceController(InvoiceService invoiceService) {
        this.invoiceService = invoiceService;
    }

    @GetMapping
    public ApiResponse<List<InvoiceSummaryResponse>> list(
            @RequestParam(required = false) PaymentStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String q) {
        return ApiResponse.ok(invoiceService.list(status, fromDate, toDate, q));
    }

    @GetMapping("/paged")
    public ApiResponse<PagedResponse<InvoiceSummaryResponse>> listPaged(
            @RequestParam(required = false) PaymentStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(invoiceService.listPaged(status, fromDate, toDate, q, page, size));
    }

    @GetMapping("/{id}")
    public ApiResponse<InvoiceResponse> getById(@PathVariable Long id) {
        return ApiResponse.ok(invoiceService.getById(id));
    }

    @PostMapping("/from-quotation/{quotationId}")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<InvoiceResponse> createFromQuotation(
            @PathVariable Long quotationId,
            @RequestBody(required = false) CreateInvoiceRequest request) {
        return ApiResponse.ok("Invoice generated successfully",
                invoiceService.createFromQuotation(quotationId, request));
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> downloadPdf(
            @PathVariable Long id,
            @RequestParam(defaultValue = "false") boolean download) {
        InvoiceResponse inv = invoiceService.getById(id);
        byte[] pdf = invoiceService.generatePdfBytes(id);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        ContentDisposition disposition = (download ? ContentDisposition.attachment() : ContentDisposition.inline())
                .filename(inv.invoiceNumber() + ".pdf")
                .build();
        headers.setContentDisposition(disposition);
        return new ResponseEntity<>(pdf, headers, HttpStatus.OK);
    }

    @PostMapping("/{id}/whatsapp-share")
    public ApiResponse<InvoiceWhatsAppShareResponse> shareWhatsApp(@PathVariable Long id) {
        return ApiResponse.ok("WhatsApp invoice share prepared", invoiceService.shareViaWhatsApp(id));
    }

    @PostMapping("/{id}/complete-work")
    public ApiResponse<InvoiceResponse> completeWork(@PathVariable Long id) {
        return ApiResponse.ok("Work marked as completed", invoiceService.markWorkCompleted(id));
    }

    @PostMapping("/{id}/send-feedback-link")
    public ApiResponse<FeedbackWhatsAppShareResponse> sendFeedbackLink(@PathVariable Long id) {
        return ApiResponse.ok("Customer feedback link prepared", invoiceService.sendFeedbackLink(id));
    }
}
