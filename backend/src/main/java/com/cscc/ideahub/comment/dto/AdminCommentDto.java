package com.cscc.ideahub.comment.dto;

import com.cscc.ideahub.idea.entity.IdeaStatus;
import com.cscc.ideahub.user.dto.AuthorDto;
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
