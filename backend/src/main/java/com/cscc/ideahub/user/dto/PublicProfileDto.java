package com.cscc.ideahub.user.dto;

import com.cscc.ideahub.user.entity.Role;
import java.time.Instant;

public record PublicProfileDto(
        Long id,
        String username,
        String fullName,
        String bio,
        String avatarUrl,
        Role role,
        Instant memberSince,
        long publishedIdeas,
        long votesReceived
) {
}
