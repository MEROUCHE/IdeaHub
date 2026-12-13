package com.cscc.ideahub.comment;

import com.cscc.ideahub.idea.AuthorDto;
import com.cscc.ideahub.idea.IdeaStatus;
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
