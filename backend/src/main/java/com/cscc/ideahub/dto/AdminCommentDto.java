package com.cscc.ideahub.dto;

import com.cscc.ideahub.entity.IdeaStatus;
import java.time.Instant;

public record AdminCommentDto(
        Long id,
        String content,
        AuthorDto author,
        Long ideaId,
        String ideaTitle,
        IdeaStatus ideaStatus,
        Instant createdAt,
        Instant updatedAt
) {
}
