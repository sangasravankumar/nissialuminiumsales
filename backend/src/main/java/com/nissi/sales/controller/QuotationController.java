package com.nissi.sales.controller;

import com.nissi.sales.common.dto.ApiResponse;
import com.nissi.sales.common.dto.PagedResponse;
import com.nissi.sales.common.enums.QuotationStatus;
import com.nissi.sales.dto.quotation.QuotationDtos.*;
import com.nissi.sales.service.QuotationService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/shop/quotations")
public class QuotationController {

    private final QuotationService quotationService;

    public QuotationController(QuotationService quotationService) {
        this.quotationService = quotationService;
    }

    @GetMapping
    public ApiResponse<List<QuotationSummaryResponse>> list(
            @RequestParam(required = false) QuotationStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String q) {
        return ApiResponse.ok(quotationService.list(status, fromDate, toDate, q));
    }

    @GetMapping("/paged")
    public ApiResponse<PagedResponse<QuotationSummaryResponse>> listPaged(
            @RequestParam(required = false) QuotationStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(quotationService.listPaged(status, fromDate, toDate, q, page, size));
    }

    @GetMapping("/{id}")
    public ApiResponse<QuotationResponse> getById(@PathVariable Long id) {
        return ApiResponse.ok(quotationService.getById(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<QuotationResponse> create(@Valid @RequestBody QuotationRequest request) {
        return ApiResponse.ok("Quotation created", quotationService.create(request));
    }

    @PutMapping("/{id}")
    public ApiResponse<QuotationResponse> update(@PathVariable Long id, @Valid @RequestBody QuotationRequest request) {
        return ApiResponse.ok("Quotation updated", quotationService.update(id, request));
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> downloadPdf(
            @PathVariable Long id,
            @RequestParam(defaultValue = "false") boolean download) {
        QuotationResponse q = quotationService.getById(id);
        byte[] pdf = quotationService.generatePdfBytes(id);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        ContentDisposition disposition = (download ? ContentDisposition.attachment() : ContentDisposition.inline())
                .filename(q.quotationNumber() + ".pdf")
                .build();
        headers.setContentDisposition(disposition);
        return new ResponseEntity<>(pdf, headers, HttpStatus.OK);
    }

    @PostMapping("/{id}/whatsapp-share")
    public ApiResponse<WhatsAppShareResponse> shareWhatsApp(@PathVariable Long id) {
        return ApiResponse.ok("WhatsApp share prepared", quotationService.shareViaWhatsApp(id));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<QuotationResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody QuotationStatusUpdateRequest request) {
        return ApiResponse.ok("Quotation status updated", quotationService.updateStatusByShop(id, request));
    }
}
