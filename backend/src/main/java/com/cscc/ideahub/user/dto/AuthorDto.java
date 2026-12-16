package com.cscc.ideahub.user.dto;

import com.cscc.ideahub.user.entity.User;

public record AuthorDto(
        Long id,
        String username,
        String fullName,
        String avatarUrl
) {

    public static AuthorDto from(User user, String avatarUrl) {
        return new AuthorDto(user.getId(), user.getUsername(), user.getFullName(), avatarUrl);
    }
}
