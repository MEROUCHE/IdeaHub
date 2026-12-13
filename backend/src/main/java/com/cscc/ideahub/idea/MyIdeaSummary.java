package com.cscc.ideahub.idea;

import java.time.Instant;

public record MyIdeaSummary(
        Long id,
        String title,
        Category category,
        IdeaStatus status,
        String rejectionReason,
        Instant createdAt,
        Instant publishedAt,
        long voteCount,
        long commentCount
) {
}
