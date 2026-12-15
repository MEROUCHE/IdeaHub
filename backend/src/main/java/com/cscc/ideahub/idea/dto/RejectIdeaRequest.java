package com.cscc.ideahub.idea.dto;

import com.cscc.ideahub.common.TextNormalization;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RejectIdeaRequest(
        @NotBlank(message = "Rejection reason is required")
        @Size(max = 500, message = "Rejection reason must be at most 500 characters")
        String reason
) {

    public RejectIdeaRequest {
        reason = TextNormalization.trim(reason);
    }
}
