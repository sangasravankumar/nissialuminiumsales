package com.nissi.sales.controller;

import com.nissi.sales.common.dto.ApiResponse;
import com.nissi.sales.dto.whatsapp.WhatsAppDtos.*;
import com.nissi.sales.service.WhatsAppCloudService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/shop/whatsapp")
public class WhatsAppController {

    private final WhatsAppCloudService whatsAppCloudService;

    public WhatsAppController(WhatsAppCloudService whatsAppCloudService) {
        this.whatsAppCloudService = whatsAppCloudService;
    }

    @GetMapping("/status")
    public ApiResponse<WhatsAppStatusResponse> status() {
        return ApiResponse.ok(whatsAppCloudService.getStatus());
    }

    @GetMapping("/messages")
    public ApiResponse<List<WhatsAppMessageLogResponse>> messages(
            @RequestParam(required = false) String referenceType) {
        return ApiResponse.ok(whatsAppCloudService.listMessages(referenceType));
    }
}
