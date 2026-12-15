package com.cscc.ideahub.idea.repository;

import com.cscc.ideahub.common.AvatarUrlResolver;
import com.cscc.ideahub.common.PageResponse;
import com.cscc.ideahub.idea.dto.AdminIdeaSummary;
import com.cscc.ideahub.idea.dto.IdeaDetail;
import com.cscc.ideahub.idea.dto.IdeaSort;
import com.cscc.ideahub.idea.dto.IdeaSummary;
import com.cscc.ideahub.idea.dto.MyIdeaSummary;
import com.cscc.ideahub.idea.entity.Category;
import com.cscc.ideahub.idea.entity.IdeaStatus;
import com.cscc.ideahub.user.dto.AuthorDto;
import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

@Repository
public class IdeaQueryRepositoryImpl implements IdeaQueryRepository {

    private final EntityManager entityManager;
    private final AvatarUrlResolver avatarUrls;

    public IdeaQueryRepositoryImpl(EntityManager entityManager, AvatarUrlResolver avatarUrls) {
        this.entityManager = entityManager;
        this.avatarUrls = avatarUrls;
    }

    @Override
    public PageResponse<IdeaSummary> findPublicFeed(
            String search,
            Category category,
            IdeaSort sort,
            Long authorId,
            Long viewerId,
            Pageable pageable
    ) {
        String searchPattern = toSearchPattern(search);

        StringBuilder where = new StringBuilder(" WHERE i.status = :status");
        if (category != null) {
            where.append(" AND i.category = :category");
        }
        if (authorId != null) {
            where.append(" AND i.user.id = :authorId");
        }
        if (searchPattern != null) {
            where.append(" AND (i.title ILIKE :pattern ESCAPE '\\' OR i.description ILIKE :pattern ESCAPE '\\')");
        }

        String orderBy = switch (sort) {
            case RECENT -> " ORDER BY i.featured DESC, i.publishedAt DESC, i.id DESC";
            case POPULAR -> " ORDER BY i.featured DESC, (SELECT COUNT(v) FROM Vote v WHERE v.idea = i) DESC, i.publishedAt DESC, i.id DESC";
        };

        String selectJpql = """
                SELECT new com.cscc.ideahub.idea.repository.IdeaQueryRepositoryImpl$FeedRow(
                    i.id,
                    i.title,
                    i.description,
                    i.category,
                    u.id,
                    u.username,
                    u.fullName,
                    u.avatarUpdatedAt,
                    i.publishedAt,
                    (SELECT COUNT(v) FROM Vote v WHERE v.idea = i),
                    (SELECT COUNT(c) FROM Comment c WHERE c.idea = i),
                    i.featured,
                    CASE WHEN :viewerId IS NOT NULL AND EXISTS (
                        SELECT 1 FROM Vote v2 WHERE v2.idea = i AND v2.user.id = :viewerId
                    ) THEN true ELSE false END
                )
                FROM Idea i
                JOIN i.user u
                """ + where + orderBy;

        TypedQuery<FeedRow> dataQuery = entityManager.createQuery(selectJpql, FeedRow.class);
        dataQuery.setParameter("status", IdeaStatus.APPROVED);
        dataQuery.setParameter("viewerId", viewerId);
        if (category != null) {
            dataQuery.setParameter("category", category);
        }
        if (authorId != null) {
            dataQuery.setParameter("authorId", authorId);
        }
        if (searchPattern != null) {
            dataQuery.setParameter("pattern", searchPattern);
        }
        dataQuery.setFirstResult((int) pageable.getOffset());
        dataQuery.setMaxResults(pageable.getPageSize());

        List<IdeaSummary> content = dataQuery.getResultList().stream()
                .map(row -> new IdeaSummary(
                        row.id(),
                        row.title(),
                        IdeaSummary.toExcerpt(row.description()),
                        row.category(),
                        new AuthorDto(row.authorId(), row.authorUsername(), row.authorFullName(), avatarUrls.resolve(row.authorId(), row.authorAvatarUpdatedAt())),
                        row.publishedAt(),
                        row.voteCount(),
                        row.commentCount(),
                        row.featured(),
                        row.hasVoted()
                ))
                .toList();

        TypedQuery<Long> countQuery = entityManager.createQuery("SELECT COUNT(i) FROM Idea i" + where, Long.class);
        countQuery.setParameter("status", IdeaStatus.APPROVED);
        if (category != null) {
            countQuery.setParameter("category", category);
        }
        if (authorId != null) {
            countQuery.setParameter("authorId", authorId);
        }
        if (searchPattern != null) {
            countQuery.setParameter("pattern", searchPattern);
        }
        long totalElements = countQuery.getSingleResult();
        int totalPages = totalElements == 0 ? 0 : (int) Math.ceil((double) totalElements / pageable.getPageSize());

        return new PageResponse<>(content, pageable.getPageNumber(), pageable.getPageSize(), totalElements, totalPages);
    }

    @Override
    public PageResponse<MyIdeaSummary> findMyIdeas(Long userId, IdeaStatus status, Pageable pageable) {
        StringBuilder where = new StringBuilder(" WHERE i.user.id = :userId");
        if (status != null) {
            where.append(" AND i.status = :status");
        }

        String selectJpql = """
                SELECT new com.cscc.ideahub.idea.dto.MyIdeaSummary(
                    i.id,
                    i.title,
                    i.category,
                    i.status,
                    i.rejectionReason,
                    i.createdAt,
                    i.publishedAt,
                    (SELECT COUNT(v) FROM Vote v WHERE v.idea = i),
                    (SELECT COUNT(c) FROM Comment c WHERE c.idea = i)
                )
                FROM Idea i
                """ + where + " ORDER BY i.createdAt DESC, i.id DESC";

        TypedQuery<MyIdeaSummary> dataQuery = entityManager.createQuery(selectJpql, MyIdeaSummary.class);
        dataQuery.setParameter("userId", userId);
        if (status != null) {
            dataQuery.setParameter("status", status);
        }
        dataQuery.setFirstResult((int) pageable.getOffset());
        dataQuery.setMaxResults(pageable.getPageSize());
        List<MyIdeaSummary> content = dataQuery.getResultList();

        TypedQuery<Long> countQuery = entityManager.createQuery("SELECT COUNT(i) FROM Idea i" + where, Long.class);
        countQuery.setParameter("userId", userId);
        if (status != null) {
            countQuery.setParameter("status", status);
        }
        long totalElements = countQuery.getSingleResult();
        int totalPages = totalElements == 0 ? 0 : (int) Math.ceil((double) totalElements / pageable.getPageSize());

        return new PageResponse<>(content, pageable.getPageNumber(), pageable.getPageSize(), totalElements, totalPages);
    }

    @Override
    public PageResponse<AdminIdeaSummary> findAdminIdeas(IdeaStatus status, String search, Pageable pageable) {
        String searchPattern = toSearchPattern(search);

        List<String> conditions = new ArrayList<>();
        if (status != null) {
            conditions.add("i.status = :status");
        }
        if (searchPattern != null) {
            conditions.add("(i.title ILIKE :pattern ESCAPE '\\'"
                    + " OR u.username ILIKE :pattern ESCAPE '\\'"
                    + " OR u.fullName ILIKE :pattern ESCAPE '\\')");
        }
        String where = conditions.isEmpty() ? "" : " WHERE " + String.join(" AND ", conditions);

        String orderBy = status == IdeaStatus.PENDING
                ? " ORDER BY i.createdAt ASC, i.id ASC"
                : " ORDER BY i.updatedAt DESC, i.id DESC";

        String selectJpql = """
                SELECT new com.cscc.ideahub.idea.repository.IdeaQueryRepositoryImpl$AdminRow(
                    i.id,
                    i.title,
                    i.category,
                    i.status,
                    i.featured,
                    i.rejectionReason,
                    u.id,
                    u.username,
                    u.fullName,
                    u.avatarUpdatedAt,
                    i.createdAt,
                    i.publishedAt,
                    i.updatedAt,
                    (SELECT COUNT(v) FROM Vote v WHERE v.idea = i),
                    (SELECT COUNT(c) FROM Comment c WHERE c.idea = i)
                )
                FROM Idea i
                JOIN i.user u
                """ + where + orderBy;

        TypedQuery<AdminRow> dataQuery = entityManager.createQuery(selectJpql, AdminRow.class);
        if (status != null) {
            dataQuery.setParameter("status", status);
        }
        if (searchPattern != null) {
            dataQuery.setParameter("pattern", searchPattern);
        }
        dataQuery.setFirstResult((int) pageable.getOffset());
        dataQuery.setMaxResults(pageable.getPageSize());

        List<AdminIdeaSummary> content = dataQuery.getResultList().stream()
                .map(row -> new AdminIdeaSummary(
                        row.id(),
                        row.title(),
                        row.category(),
                        row.status(),
                        row.featured(),
                        row.rejectionReason(),
                        new AuthorDto(row.authorId(), row.authorUsername(), row.authorFullName(), avatarUrls.resolve(row.authorId(), row.authorAvatarUpdatedAt())),
                        row.createdAt(),
                        row.publishedAt(),
                        row.updatedAt(),
                        row.voteCount(),
                        row.commentCount()
                ))
                .toList();

        TypedQuery<Long> countQuery = entityManager.createQuery(
                "SELECT COUNT(i) FROM Idea i JOIN i.user u" + where, Long.class);
        if (status != null) {
            countQuery.setParameter("status", status);
        }
        if (searchPattern != null) {
            countQuery.setParameter("pattern", searchPattern);
        }
        long totalElements = countQuery.getSingleResult();
        int totalPages = totalElements == 0 ? 0 : (int) Math.ceil((double) totalElements / pageable.getPageSize());

        return new PageResponse<>(content, pageable.getPageNumber(), pageable.getPageSize(), totalElements, totalPages);
    }

    @Override
    public IdeaDetail findDetailById(Long ideaId, Long viewerId, boolean includeRejectionReason) {
        String jpql = """
                SELECT new com.cscc.ideahub.idea.repository.IdeaQueryRepositoryImpl$DetailRow(
                    i.id,
                    i.title,
                    i.description,
                    i.category,
                    i.status,
                    u.id,
                    u.username,
                    u.fullName,
                    u.avatarUpdatedAt,
                    i.createdAt,
                    i.publishedAt,
                    i.updatedAt,
                    (SELECT COUNT(v) FROM Vote v WHERE v.idea = i),
                    (SELECT COUNT(c) FROM Comment c WHERE c.idea = i),
                    i.featured,
                    CASE WHEN :viewerId IS NOT NULL AND EXISTS (
                        SELECT 1 FROM Vote v2 WHERE v2.idea = i AND v2.user.id = :viewerId
                    ) THEN true ELSE false END,
                    i.rejectionReason
                )
                FROM Idea i
                JOIN i.user u
                WHERE i.id = :ideaId
                """;

        DetailRow row = entityManager.createQuery(jpql, DetailRow.class)
                .setParameter("ideaId", ideaId)
                .setParameter("viewerId", viewerId)
                .getSingleResult();

        return new IdeaDetail(
                row.id(),
                row.title(),
                IdeaSummary.toExcerpt(row.description()),
                row.description(),
                row.category(),
                row.status(),
                new AuthorDto(row.authorId(), row.authorUsername(), row.authorFullName(), avatarUrls.resolve(row.authorId(), row.authorAvatarUpdatedAt())),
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

    private static String toSearchPattern(String search) {
        if (search == null) {
            return null;
        }
        String trimmed = search.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        String escaped = trimmed
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
        return "%" + escaped + "%";
    }

    public record FeedRow(
            Long id,
            String title,
            String description,
            Category category,
            Long authorId,
            String authorUsername,
            String authorFullName,
            Instant authorAvatarUpdatedAt,
            Instant publishedAt,
            long voteCount,
            long commentCount,
            boolean featured,
            boolean hasVoted
    ) {
    }

    public record AdminRow(
            Long id,
            String title,
            Category category,
            IdeaStatus status,
            boolean featured,
            String rejectionReason,
            Long authorId,
            String authorUsername,
            String authorFullName,
            Instant authorAvatarUpdatedAt,
            Instant createdAt,
            Instant publishedAt,
            Instant updatedAt,
            long voteCount,
            long commentCount
    ) {
    }

    public record DetailRow(
            Long id,
            String title,
            String description,
            Category category,
            IdeaStatus status,
            Long authorId,
            String authorUsername,
            String authorFullName,
            Instant authorAvatarUpdatedAt,
            Instant createdAt,
            Instant publishedAt,
            Instant updatedAt,
            long voteCount,
            long commentCount,
            boolean featured,
            boolean hasVoted,
            String rejectionReason
    ) {
    }
}
