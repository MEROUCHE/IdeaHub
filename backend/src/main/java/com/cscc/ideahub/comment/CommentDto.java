package com.cscc.ideahub.comment;

import com.cscc.ideahub.idea.AuthorDto;
import java.time.Instant;

public record CommentDto(
        Long id,
        String content,
        AuthorDto author,
        Instant createdAt,
        Instant updatedAt
) {
}
