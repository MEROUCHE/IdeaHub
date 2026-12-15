package com.cscc.ideahub.idea.dto;

import com.cscc.ideahub.idea.entity.Category;
import com.cscc.ideahub.idea.entity.IdeaStatus;
import com.cscc.ideahub.user.dto.AuthorDto;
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
