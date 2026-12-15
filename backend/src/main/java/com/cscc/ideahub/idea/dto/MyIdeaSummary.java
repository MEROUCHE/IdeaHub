package com.cscc.ideahub.idea.dto;

import com.cscc.ideahub.idea.entity.Category;
import com.cscc.ideahub.idea.entity.IdeaStatus;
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
