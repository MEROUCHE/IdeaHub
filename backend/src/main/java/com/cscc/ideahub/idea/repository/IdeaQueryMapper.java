package com.cscc.ideahub.idea.repository;

import com.cscc.ideahub.common.AvatarUrlResolver;
import com.cscc.ideahub.idea.dto.AdminIdeaSummary;
import com.cscc.ideahub.idea.dto.IdeaDetail;
import com.cscc.ideahub.idea.dto.IdeaSummary;
import com.cscc.ideahub.user.dto.AuthorDto;
import java.time.Instant;

final class IdeaQueryMapper {

    private final AvatarUrlResolver avatarUrls;

    IdeaQueryMapper(AvatarUrlResolver avatarUrls) {
        this.avatarUrls = avatarUrls;
    }

    IdeaSummary toSummary(FeedRow row) {
        return new IdeaSummary(
                row.id(),
                row.title(),
                IdeaSummary.toExcerpt(row.description()),
                row.category(),
                toAuthor(row.authorId(), row.authorUsername(), row.authorFullName(), row.authorAvatarUpdatedAt()),
                row.publishedAt(),
                row.voteCount(),
                row.commentCount(),
                row.featured(),
                row.hasVoted()
        );
    }

    AdminIdeaSummary toAdminSummary(AdminRow row) {
        return new AdminIdeaSummary(
                row.id(),
                row.title(),
                row.category(),
                row.status(),
                row.featured(),
                row.rejectionReason(),
                toAuthor(row.authorId(), row.authorUsername(), row.authorFullName(), row.authorAvatarUpdatedAt()),
                row.createdAt(),
                row.publishedAt(),
                row.updatedAt(),
                row.voteCount(),
                row.commentCount()
        );
    }

    IdeaDetail toDetail(DetailRow row, boolean includeRejectionReason) {
        return new IdeaDetail(
                row.id(),
                row.title(),
                IdeaSummary.toExcerpt(row.description()),
                row.description(),
                row.category(),
                row.status(),
                toAuthor(row.authorId(), row.authorUsername(), row.authorFullName(), row.authorAvatarUpdatedAt()),
                row.createdAt(),
                row.publishedAt(),
                row.updatedAt(),
                row.voteCount(),
                row.commentCount(),
                row.featured(),
                row.hasVoted(),
                includeRejectionReason ? row.rejectionReason() : null
        );
    }

    private AuthorDto toAuthor(Long id, String username, String fullName, Instant avatarUpdatedAt) {
        return new AuthorDto(id, username, fullName, avatarUrls.resolve(id, avatarUpdatedAt));
    }
}
