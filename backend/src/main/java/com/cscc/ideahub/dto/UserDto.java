package com.cscc.ideahub.dto;

import com.cscc.ideahub.entity.Role;
import com.cscc.ideahub.entity.User;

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
