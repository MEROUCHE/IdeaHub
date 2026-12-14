package com.cscc.ideahub.dto;

import java.time.Instant;

public record CommentDto(
        Long id,
        String content,
        AuthorDto author,
        Instant createdAt,
        Instant updatedAt
) {
}
