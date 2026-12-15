package com.cscc.ideahub.comment.repository;

import com.cscc.ideahub.comment.entity.Comment;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    long countByIdeaId(Long ideaId);

    @EntityGraph(attributePaths = "user")
    Page<Comment> findByIdeaIdOrderByCreatedAtAscIdAsc(Long ideaId, Pageable pageable);

    @EntityGraph(attributePaths = "user")
    Optional<Comment> findWithUserById(Long id);

    @EntityGraph(attributePaths = {"user", "idea"})
    Page<Comment> findAllByOrderByCreatedAtDescIdDesc(Pageable pageable);
}
