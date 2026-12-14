package com.cscc.ideahub.dto;

public record AuthorDto(
        Long id,
        String username,
        String fullName,
        String avatarUrl
) {
}
