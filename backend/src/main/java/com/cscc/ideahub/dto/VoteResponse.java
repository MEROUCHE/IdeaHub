package com.cscc.ideahub.dto;

public record VoteResponse(
        Long ideaId,
        long voteCount,
        boolean hasVoted
) {
}
