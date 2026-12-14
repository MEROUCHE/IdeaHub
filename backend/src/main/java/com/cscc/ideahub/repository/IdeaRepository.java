package com.cscc.ideahub.repository;

import com.cscc.ideahub.entity.Idea;
import com.cscc.ideahub.entity.IdeaStatus;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IdeaRepository extends JpaRepository<Idea, Long>, IdeaQueryRepository {

    @EntityGraph(attributePaths = "user")   // use your field name for the author
    Optional<Idea> findWithUserById(Long id);

    long countByStatus(IdeaStatus status);

    long countByUserIdAndStatus(Long userId, IdeaStatus status);
}
