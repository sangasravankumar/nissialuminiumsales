package com.nissi.sales.controller;

import com.nissi.sales.common.dto.ApiResponse;
import com.nissi.sales.common.dto.PagedResponse;
import com.nissi.sales.common.enums.PaymentMode;
import com.nissi.sales.common.enums.PaymentType;
import com.nissi.sales.dto.payment.PaymentDtos.*;
import com.nissi.sales.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/shop/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping
    public ApiResponse<List<PaymentResponse>> list(
            @RequestParam(required = false) PaymentType type,
            @RequestParam(required = false) PaymentMode mode,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String q) {
        return ApiResponse.ok(paymentService.list(type, mode, fromDate, toDate, q));
    }

    @GetMapping("/paged")
    public ApiResponse<PagedResponse<PaymentResponse>> listPaged(
            @RequestParam(required = false) PaymentType type,
            @RequestParam(required = false) PaymentMode mode,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(paymentService.listPaged(type, mode, fromDate, toDate, q, page, size));
    }

    @GetMapping("/invoice/{invoiceId}")
    public ApiResponse<List<PaymentResponse>> listByInvoice(@PathVariable Long invoiceId) {
        return ApiResponse.ok(paymentService.listByInvoice(invoiceId));
    }

    @GetMapping("/outstanding")
    public ApiResponse<OutstandingSummaryResponse> outstanding() {
        return ApiResponse.ok(paymentService.getOutstandingSummary());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<PaymentResponse> record(@Valid @RequestBody RecordPaymentRequest request) {
        return ApiResponse.ok("Payment recorded successfully", paymentService.recordPayment(request));
    }

    @GetMapping("/{paymentId}/receipt-pdf")
    public ResponseEntity<byte[]> downloadReceiptPdf(
            @PathVariable Long paymentId,
            @RequestParam(defaultValue = "false") boolean download) {
        byte[] pdf = paymentService.generateReceiptPdfBytes(paymentId);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        ContentDisposition disposition = (download ? ContentDisposition.attachment() : ContentDisposition.inline())
                .filename("receipt-" + paymentId + ".pdf")
                .build();
        headers.setContentDisposition(disposition);
        return new ResponseEntity<>(pdf, headers, HttpStatus.OK);
    }

    @PostMapping("/{paymentId}/whatsapp-share")
    public ApiResponse<PaymentWhatsAppShareResponse> shareWhatsApp(@PathVariable Long paymentId) {
        return ApiResponse.ok("Payment WhatsApp message prepared", paymentService.sharePaymentViaWhatsApp(paymentId));
    }
}
