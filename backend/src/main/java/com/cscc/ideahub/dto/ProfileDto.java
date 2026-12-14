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

    public static ProfileDto from(User user) {
        return new ProfileDto(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getFullName(),
                user.getRole(),
                user.getAvatarUrl(),
                user.getBio(),
                user.getCreatedAt()
        );
    }
}
