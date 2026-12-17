package com.nissi.sales.controller;

import com.nissi.sales.common.dto.ApiResponse;
import com.nissi.sales.dto.feedback.FeedbackDtos.*;
import com.nissi.sales.service.FeedbackService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/shop/feedback")
public class FeedbackController {

    private final FeedbackService feedbackService;

    public FeedbackController(FeedbackService feedbackService) {
        this.feedbackService = feedbackService;
    }

    @GetMapping
    public ApiResponse<FeedbackSummaryResponse> list() {
        return ApiResponse.ok(feedbackService.listShopFeedbacks());
    }

    @PostMapping("/{id}/allow-resubmit")
    public ApiResponse<FeedbackItemResponse> allowResubmit(@PathVariable Long id) {
        return ApiResponse.ok("Customer resubmission enabled", feedbackService.allowResubmission(id));
    }
}
