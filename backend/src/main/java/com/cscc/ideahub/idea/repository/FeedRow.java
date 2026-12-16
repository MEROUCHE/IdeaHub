package com.cscc.ideahub.idea.repository;

import com.cscc.ideahub.idea.entity.Category;
import java.time.Instant;

public record FeedRow(
        Long id,
        String title,
        String description,
        Category category,
        Long authorId,
        String authorUsername,
        String authorFullName,
        Instant authorAvatarUpdatedAt,
        Instant publishedAt,
        long voteCount,
        long commentCount,
        boolean featured,
        boolean hasVoted
) {
}
