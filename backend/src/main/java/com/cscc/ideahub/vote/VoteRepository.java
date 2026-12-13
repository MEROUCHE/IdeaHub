package com.cscc.ideahub.vote;

import org.springframework.data.jpa.repository.JpaRepository;

public interface VoteRepository extends JpaRepository<Vote, Long> {

    long countByIdeaId(Long ideaId);

    boolean existsByUserIdAndIdeaId(Long userId, Long ideaId);

    long deleteByUserIdAndIdeaId(Long userId, Long ideaId);
}
