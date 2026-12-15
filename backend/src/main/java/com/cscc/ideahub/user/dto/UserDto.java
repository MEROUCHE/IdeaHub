package com.cscc.ideahub.user.dto;

import com.cscc.ideahub.user.entity.Role;
import com.cscc.ideahub.user.entity.User;

public record UserDto(
        Long id,
        String username,
        String email,
        String fullName,
        Role role,
        String avatarUrl
) {

    public static UserDto from(User user, String avatarUrl) {
        return new UserDto(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getFullName(),
                user.getRole(),
                avatarUrl
        );
    }
}
