package com.cscc.ideahub.idea;

import com.cscc.ideahub.common.PageResponse;
import org.springframework.data.domain.Pageable;

public interface IdeaQueryRepository {

    PageResponse<IdeaSummary> findPublicFeed(
            String search,
            Category category,
            IdeaSort sort,
            Long viewerId,
            Pageable pageable
    );

    PageResponse<MyIdeaSummary> findMyIdeas(
            Long userId,
            IdeaStatus status,
            Pageable pageable
    );

    PageResponse<AdminIdeaSummary> findAdminIdeas(
            IdeaStatus status,
            String search,
            Pageable pageable
    );

    IdeaDetail findDetailById(Long ideaId, Long viewerId, boolean includeRejectionReason);
}
