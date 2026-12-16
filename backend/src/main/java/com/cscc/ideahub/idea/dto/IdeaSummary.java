package com.cscc.ideahub.idea.dto;

import com.cscc.ideahub.idea.entity.Category;
import com.cscc.ideahub.user.dto.AuthorDto;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.Instant;

public record IdeaSummary(
        Long id,
        String title,
        String excerpt,
        Category category,
        AuthorDto author,
        Instant publishedAt,
        long voteCount,
        long commentCount,
        @JsonProperty("isFeatured") boolean isFeatured,
        @JsonProperty("hasVoted") boolean hasVoted
) {

    private static final int EXCERPT_MAX_LENGTH = 200;

    public static String toExcerpt(String description) {
        if (description == null) {
            return "";
        }
        String trimmed = description.trim();
        if (trimmed.length() <= EXCERPT_MAX_LENGTH) {
            return trimmed;
        }
        return trimmed.substring(0, EXCERPT_MAX_LENGTH) + "...";
    }
}
