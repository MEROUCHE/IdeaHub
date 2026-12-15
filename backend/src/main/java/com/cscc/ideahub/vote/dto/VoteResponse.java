package com.cscc.ideahub.vote.dto;

public record VoteResponse(
        Long ideaId,
        long voteCount,
        boolean hasVoted
) {
}
