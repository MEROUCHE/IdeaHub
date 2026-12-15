package com.cscc.ideahub.comment.dto;

import com.cscc.ideahub.common.TextNormalization;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CommentRequest(
        @NotBlank(message = "Comment content is required")
        @Size(min = 1, max = 1000, message = "Comment content must be between 1 and 1000 characters")
        String content
) {

    public CommentRequest {
        content = TextNormalization.trim(content);
    }
}
