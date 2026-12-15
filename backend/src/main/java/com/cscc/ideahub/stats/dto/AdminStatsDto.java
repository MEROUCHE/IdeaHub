package com.cscc.ideahub.stats.dto;

public record AdminStatsDto(
        long pendingIdeas,
        long publishedIdeas,
        long members,
        long totalVotes
) {
}
