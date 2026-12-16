package com.cscc.ideahub.idea.repository;

import com.cscc.ideahub.idea.entity.Category;
import com.cscc.ideahub.idea.entity.IdeaStatus;
import java.time.Instant;

public record AdminRow(
        Long id,
        String title,
        Category category,
        IdeaStatus status,
        boolean featured,
        String rejectionReason,
        Long authorId,
        String authorUsername,
        String authorFullName,
        Instant authorAvatarUpdatedAt,
        Instant createdAt,
        Instant publishedAt,
        Instant updatedAt,
        long voteCount,
        long commentCount
) {
}
