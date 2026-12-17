package com.nissi.sales.controller;

import com.nissi.sales.common.dto.ApiResponse;
import com.nissi.sales.dto.feedback.FeedbackDtos.*;
import com.nissi.sales.service.FeedbackService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/public/feedback")
public class PublicFeedbackController {

    private final FeedbackService feedbackService;

    public PublicFeedbackController(FeedbackService feedbackService) {
        this.feedbackService = feedbackService;
    }

    @GetMapping("/{token}")
    public ApiResponse<PublicFeedbackPageResponse> view(@PathVariable String token) {
        return ApiResponse.ok(feedbackService.getPublicFeedbackPage(token));
    }

    @PostMapping("/{token}")
    public ApiResponse<PublicFeedbackPageResponse> submit(
            @PathVariable String token,
            @Valid @RequestBody SubmitFeedbackRequest request) {
        return ApiResponse.ok("Thank you for your feedback!", feedbackService.submitPublicFeedback(token, request));
    }
}
