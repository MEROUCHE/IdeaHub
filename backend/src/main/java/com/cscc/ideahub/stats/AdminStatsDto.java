package com.cscc.ideahub.stats;

public record AdminStatsDto(
        long pendingIdeas,
        long publishedIdeas,
        long members,
        long totalVotes
) {
}
