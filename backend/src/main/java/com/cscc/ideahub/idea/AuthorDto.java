package com.cscc.ideahub.idea;

public record AuthorDto(
        Long id,
        String username,
        String fullName,
        String avatarUrl
) {
}
