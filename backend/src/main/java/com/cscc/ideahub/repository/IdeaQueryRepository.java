package com.cscc.ideahub.repository;

import com.cscc.ideahub.common.IdeaSort;
import com.cscc.ideahub.common.PageResponse;
import com.cscc.ideahub.dto.AdminIdeaSummary;
import com.cscc.ideahub.dto.IdeaDetail;
import com.cscc.ideahub.dto.IdeaSummary;
import com.cscc.ideahub.dto.MyIdeaSummary;
import com.cscc.ideahub.entity.Category;
import com.cscc.ideahub.entity.IdeaStatus;
import org.springframework.data.domain.Pageable;

public interface IdeaQueryRepository {

    PageResponse<IdeaSummary> findPublicFeed(
            String search,
            Category category,
            IdeaSort sort,
            Long authorId,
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
