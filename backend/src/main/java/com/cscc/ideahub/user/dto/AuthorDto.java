package com.cscc.ideahub.user.dto;

public record AuthorDto(
        Long id,
        String username,
        String fullName,
        String avatarUrl
) {
}
