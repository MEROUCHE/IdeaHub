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
import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import jakarta.persistence.TypedQuery;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

@Repository
public class IdeaQueryRepositoryImpl implements IdeaQueryRepository {

    private static final String FEED_SELECT_JPQL = """
            SELECT new com.cscc.ideahub.idea.repository.FeedRow(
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
            """;

    private static final String ADMIN_SELECT_JPQL = """
            SELECT new com.cscc.ideahub.idea.repository.AdminRow(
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
            """;

    private static final String DETAIL_JPQL = """
            SELECT new com.cscc.ideahub.idea.repository.DetailRow(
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

    private final EntityManager entityManager;
    private final IdeaQueryMapper mapper;

    public IdeaQueryRepositoryImpl(EntityManager entityManager, AvatarUrlResolver avatarUrls) {
        this.entityManager = entityManager;
        this.mapper = new IdeaQueryMapper(avatarUrls);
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
        String searchPattern = SearchPattern.toContainsPattern(search);

        StringBuilder where = new StringBuilder(" WHERE i.status = :status");
        if (category != null) {
            where.append(" AND i.category = :category");
        }
        if (authorId != null) {
            where.append(" AND i.user.id = :authorId");
        }
        if (searchPattern != null) {
            where.append(" AND (i.title ILIKE :pattern" + SearchPattern.JPQL_ESCAPE
                    + " OR i.description ILIKE :pattern" + SearchPattern.JPQL_ESCAPE + ")");
        }

        String orderBy = switch (sort) {
            case RECENT -> " ORDER BY i.featured DESC, i.publishedAt DESC, i.id DESC";
            case POPULAR -> " ORDER BY i.featured DESC, (SELECT COUNT(v) FROM Vote v WHERE v.idea = i) DESC, i.publishedAt DESC, i.id DESC";
        };

        TypedQuery<FeedRow> dataQuery = entityManager.createQuery(
                FEED_SELECT_JPQL + where + orderBy, FeedRow.class);
        bindFeedFilters(dataQuery, category, authorId, searchPattern);
        dataQuery.setParameter("viewerId", viewerId);
        dataQuery.setFirstResult((int) pageable.getOffset());
        dataQuery.setMaxResults(pageable.getPageSize());

        List<IdeaSummary> content = dataQuery.getResultList().stream()
                .map(mapper::toSummary)
                .toList();
        long totalElements = countFeed(where.toString(), category, authorId, searchPattern);
        return PageResponse.of(content, pageable, totalElements);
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
        bindMyIdeasFilters(dataQuery, userId, status);
        dataQuery.setFirstResult((int) pageable.getOffset());
        dataQuery.setMaxResults(pageable.getPageSize());
        List<MyIdeaSummary> content = dataQuery.getResultList();

        TypedQuery<Long> countQuery = entityManager.createQuery(
                "SELECT COUNT(i) FROM Idea i" + where, Long.class);
        bindMyIdeasFilters(countQuery, userId, status);
        return PageResponse.of(content, pageable, countQuery.getSingleResult());
    }

    @Override
    public PageResponse<AdminIdeaSummary> findAdminIdeas(IdeaStatus status, String search, Pageable pageable) {
        String searchPattern = SearchPattern.toContainsPattern(search);
        String where = buildAdminWhere(status, searchPattern);

        String orderBy = status == IdeaStatus.PENDING
                ? " ORDER BY i.createdAt ASC, i.id ASC"
                : " ORDER BY i.updatedAt DESC, i.id DESC";

        TypedQuery<AdminRow> dataQuery = entityManager.createQuery(
                ADMIN_SELECT_JPQL + where + orderBy, AdminRow.class);
        bindAdminFilters(dataQuery, status, searchPattern);
        dataQuery.setFirstResult((int) pageable.getOffset());
        dataQuery.setMaxResults(pageable.getPageSize());

        List<AdminIdeaSummary> content = dataQuery.getResultList().stream()
                .map(mapper::toAdminSummary)
                .toList();

        TypedQuery<Long> countQuery = entityManager.createQuery(
                "SELECT COUNT(i) FROM Idea i JOIN i.user u" + where, Long.class);
        bindAdminFilters(countQuery, status, searchPattern);
        return PageResponse.of(content, pageable, countQuery.getSingleResult());
    }

    @Override
    public IdeaDetail findDetailById(Long ideaId, Long viewerId, boolean includeRejectionReason) {
        DetailRow row = entityManager.createQuery(DETAIL_JPQL, DetailRow.class)
                .setParameter("ideaId", ideaId)
                .setParameter("viewerId", viewerId)
                .getSingleResult();
        return mapper.toDetail(row, includeRejectionReason);
    }

    private long countFeed(String where, Category category, Long authorId, String searchPattern) {
        TypedQuery<Long> countQuery = entityManager.createQuery(
                "SELECT COUNT(i) FROM Idea i" + where, Long.class);
        bindFeedFilters(countQuery, category, authorId, searchPattern);
        return countQuery.getSingleResult();
    }

    private static void bindFeedFilters(
            Query query,
            Category category,
            Long authorId,
            String searchPattern
    ) {
        query.setParameter("status", IdeaStatus.APPROVED);
        if (category != null) {
            query.setParameter("category", category);
        }
        if (authorId != null) {
            query.setParameter("authorId", authorId);
        }
        if (searchPattern != null) {
            query.setParameter("pattern", searchPattern);
        }
    }

    private static void bindMyIdeasFilters(Query query, Long userId, IdeaStatus status) {
        query.setParameter("userId", userId);
        if (status != null) {
            query.setParameter("status", status);
        }
    }

    private static String buildAdminWhere(IdeaStatus status, String searchPattern) {
        List<String> conditions = new ArrayList<>();
        if (status != null) {
            conditions.add("i.status = :status");
        }
        if (searchPattern != null) {
            conditions.add("(i.title ILIKE :pattern" + SearchPattern.JPQL_ESCAPE
                    + " OR u.username ILIKE :pattern" + SearchPattern.JPQL_ESCAPE
                    + " OR u.fullName ILIKE :pattern" + SearchPattern.JPQL_ESCAPE + ")");
        }
        return conditions.isEmpty() ? "" : " WHERE " + String.join(" AND ", conditions);
    }

    private static void bindAdminFilters(Query query, IdeaStatus status, String searchPattern) {
        if (status != null) {
            query.setParameter("status", status);
        }
        if (searchPattern != null) {
            query.setParameter("pattern", searchPattern);
        }
    }
}
