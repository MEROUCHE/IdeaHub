package com.cscc.ideahub.idea.dto;

import com.cscc.ideahub.common.TextNormalization;
import com.cscc.ideahub.idea.entity.Category;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record IdeaRequest(
        @NotBlank(message = "Title is required")
        @Size(min = 3, max = 120, message = "Title must be between 3 and 120 characters")
        String title,

        @NotBlank(message = "Description is required")
        @Size(min = 10, max = 5000, message = "Description must be between 10 and 5000 characters")
        String description,

        @NotNull(message = "Category is required")
        Category category
) {

    public IdeaRequest {
        title = TextNormalization.trim(title);
        description = TextNormalization.trim(description);
    }
}
