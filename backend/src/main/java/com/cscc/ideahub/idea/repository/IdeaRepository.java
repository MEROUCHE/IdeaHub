package com.cscc.ideahub.idea.repository;

import com.cscc.ideahub.idea.entity.Idea;
import com.cscc.ideahub.idea.entity.IdeaStatus;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IdeaRepository extends JpaRepository<Idea, Long>, IdeaQueryRepository {

    @EntityGraph(attributePaths = "user")   // use your field name for the author
    Optional<Idea> findWithUserById(Long id);

    long countByStatus(IdeaStatus status);

    long countByUserIdAndStatus(Long userId, IdeaStatus status);
}
