package com.nissi.sales.dto.feedback;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class FeedbackDtos {

    private FeedbackDtos() {}

    public record SubmitFeedbackRequest(
            @NotNull @Min(1) @Max(5) Integer overallRating,
            @NotNull @Min(1) @Max(5) Integer serviceQuality,
            @NotNull @Min(1) @Max(5) Integer workQuality,
            @NotNull @Min(1) @Max(5) Integer timeliness,
            String comments
    ) {}

    public record FeedbackItemResponse(
            Long id,
            Long customerId,
            String customerName,
            String customerMobile,
            String siteName,
            Long invoiceId,
            String invoiceNumber,
            LocalDate invoiceDate,
            Integer overallRating,
            Integer serviceQuality,
            Integer workQuality,
            Integer timeliness,
            String comments,
            boolean resubmissionAllowed,
            Instant submittedAt
    ) {}

    public record FeedbackSummaryResponse(
            long totalFeedbackCount,
            double averageOverall,
            double averageServiceQuality,
            double averageWorkQuality,
            double averageTimeliness,
            List<FeedbackItemResponse> feedbacks
    ) {}

    public record PublicFeedbackPageResponse(
            String shopName,
            String shopTagline,
            String shopMobile,
            String customerName,
            String siteName,
            String invoiceNumber,
            LocalDate invoiceDate,
            List<String> workDescriptions,
            boolean expired,
            boolean eligible,
            boolean alreadySubmitted,
            boolean resubmissionAllowed,
            FeedbackItemResponse submittedFeedback
    ) {}
}
