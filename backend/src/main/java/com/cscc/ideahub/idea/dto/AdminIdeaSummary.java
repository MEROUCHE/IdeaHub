package com.cscc.ideahub.idea.dto;

import com.cscc.ideahub.idea.entity.Category;
import com.cscc.ideahub.idea.entity.IdeaStatus;
import com.cscc.ideahub.user.dto.AuthorDto;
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
