package com.cscc.ideahub.dto;

public record AdminStatsDto(
        long pendingIdeas,
        long publishedIdeas,
        long members,
        long totalVotes
) {
}
