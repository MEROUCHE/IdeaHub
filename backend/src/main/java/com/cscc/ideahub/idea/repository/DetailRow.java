package com.cscc.ideahub.idea.repository;

import com.cscc.ideahub.idea.entity.Category;
import com.cscc.ideahub.idea.entity.IdeaStatus;
import java.time.Instant;

public record DetailRow(
        Long id,
        String title,
        String description,
        Category category,
        IdeaStatus status,
        Long authorId,
        String authorUsername,
        String authorFullName,
        Instant authorAvatarUpdatedAt,
        Instant createdAt,
        Instant publishedAt,
        Instant updatedAt,
        long voteCount,
        long commentCount,
        boolean featured,
        boolean hasVoted,
        String rejectionReason
) {
}
