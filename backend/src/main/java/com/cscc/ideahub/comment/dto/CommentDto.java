package com.cscc.ideahub.comment.dto;

import com.cscc.ideahub.user.dto.AuthorDto;
import java.time.Instant;

public record CommentDto(
        Long id,
        String content,
        AuthorDto author,
        Instant createdAt,
        Instant updatedAt
) {
}
