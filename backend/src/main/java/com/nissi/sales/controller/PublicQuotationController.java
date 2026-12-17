package com.nissi.sales.controller;

import com.nissi.sales.common.dto.ApiResponse;
import com.nissi.sales.dto.quotation.QuotationDtos.*;
import com.nissi.sales.service.QuotationService;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/public/quotations")
public class PublicQuotationController {

    private final QuotationService quotationService;

    public PublicQuotationController(QuotationService quotationService) {
        this.quotationService = quotationService;
    }

    @GetMapping("/{token}")
    public ApiResponse<PublicQuotationResponse> view(@PathVariable String token) {
        return ApiResponse.ok(quotationService.getPublicQuotation(token));
    }

    @GetMapping("/{token}/pdf")
    public ResponseEntity<byte[]> pdf(@PathVariable String token) {
        PublicQuotationResponse q = quotationService.getPublicQuotation(token);
        byte[] pdf = quotationService.getPublicQuotationPdf(token);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(ContentDisposition.inline()
                .filename(q.quotationNumber() + ".pdf")
                .build());
        return new ResponseEntity<>(pdf, headers, HttpStatus.OK);
    }

    @PostMapping("/{token}/respond")
    public ApiResponse<PublicQuotationResponse> respond(
            @PathVariable String token,
            @Valid @RequestBody PublicQuotationDecisionRequest request) {
        return ApiResponse.ok("Response recorded", quotationService.respondPublicQuotation(token, request));
    }
}
