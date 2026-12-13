package com.cscc.ideahub.comment;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    long countByIdeaId(Long ideaId);
}
