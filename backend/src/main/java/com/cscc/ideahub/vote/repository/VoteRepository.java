package com.cscc.ideahub.vote.repository;

import com.cscc.ideahub.idea.entity.IdeaStatus;
import com.cscc.ideahub.vote.entity.Vote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface VoteRepository extends JpaRepository<Vote, Long> {

    long countByIdeaId(Long ideaId);

    boolean existsByUserIdAndIdeaId(Long userId, Long ideaId);

    long deleteByUserIdAndIdeaId(Long userId, Long ideaId);

    @Query("SELECT COUNT(v) FROM Vote v WHERE v.idea.user.id = :userId AND v.idea.status = :status")
    long countVotesForAuthorIdeas(@Param("userId") Long userId, @Param("status") IdeaStatus status);

    @Modifying
    @Query(value = """
            INSERT INTO votes (user_id, idea_id)
            VALUES (:userId, :ideaId)
            ON CONFLICT (user_id, idea_id) DO NOTHING
            """, nativeQuery = true)
    void insertIfAbsent(@Param("userId") Long userId, @Param("ideaId") Long ideaId);
}
