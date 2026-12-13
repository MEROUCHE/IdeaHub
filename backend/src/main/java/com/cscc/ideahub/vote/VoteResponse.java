package com.cscc.ideahub.vote;

public record VoteResponse(
        Long ideaId,
        long voteCount,
        boolean hasVoted
) {
}
