package com.cscc.ideahub.idea;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface IdeaRepository extends JpaRepository<Idea, Long>, IdeaQueryRepository {

    @EntityGraph(attributePaths = "user")   // use your field name for the author
    Optional<Idea> findWithUserById(Long id);

    long countByStatus(IdeaStatus status);
}