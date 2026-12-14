package com.cscc.ideahub.dto;

import com.cscc.ideahub.entity.Role;
import com.cscc.ideahub.entity.User;
import java.time.Instant;

public record ProfileDto(
        Long id,
        String username,
        String email,
        String fullName,
        Role role,
        String avatarUrl,
        String bio,
        Instant createdAt
) {

    public static ProfileDto from(User user, String avatarUrl) {
        return new ProfileDto(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getFullName(),
                user.getRole(),
                avatarUrl,
                user.getBio(),
                user.getCreatedAt()
        );
    }
}
