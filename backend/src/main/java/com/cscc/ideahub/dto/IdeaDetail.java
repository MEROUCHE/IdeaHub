package com.cscc.ideahub.dto;

import com.cscc.ideahub.entity.Category;
import com.cscc.ideahub.entity.IdeaStatus;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.Instant;

public record IdeaDetail(
        Long id,
        String title,
        String excerpt,
        String description,
        Category category,
        IdeaStatus status,
        AuthorDto author,
        Instant createdAt,
        Instant publishedAt,
        Instant updatedAt,
        long voteCount,
        long commentCount,
        @JsonProperty("isFeatured") boolean isFeatured,
        @JsonProperty("hasVoted") boolean hasVoted,
        String rejectionReason
) {
}
