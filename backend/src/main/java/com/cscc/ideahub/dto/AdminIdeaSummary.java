package com.cscc.ideahub.dto;

import com.cscc.ideahub.entity.Category;
import com.cscc.ideahub.entity.IdeaStatus;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.Instant;

public record AdminIdeaSummary(
        Long id,
        String title,
        Category category,
        IdeaStatus status,
        @JsonProperty("isFeatured") boolean isFeatured,
        String rejectionReason,
        AuthorDto author,
        Instant createdAt,
        Instant publishedAt,
        Instant updatedAt,
        long voteCount,
        long commentCount
) {
}
