package com.cscc.ideahub.idea.service;

import com.cscc.ideahub.common.ApiMessages;
import com.cscc.ideahub.common.BadRequestException;
import com.cscc.ideahub.common.ConflictException;
import com.cscc.ideahub.common.ForbiddenException;
import com.cscc.ideahub.common.NotFoundException;
import com.cscc.ideahub.common.PageResponse;
import com.cscc.ideahub.idea.dto.AdminIdeaSummary;
import com.cscc.ideahub.idea.dto.IdeaDetail;
import com.cscc.ideahub.idea.dto.IdeaRequest;
import com.cscc.ideahub.idea.dto.IdeaSort;
import com.cscc.ideahub.idea.dto.IdeaSummary;
import com.cscc.ideahub.idea.dto.MyIdeaSummary;
import com.cscc.ideahub.idea.dto.RejectIdeaRequest;
import com.cscc.ideahub.idea.entity.Category;
import com.cscc.ideahub.idea.entity.Idea;
import com.cscc.ideahub.idea.entity.IdeaStatus;
import com.cscc.ideahub.idea.repository.IdeaRepository;
import com.cscc.ideahub.security.UserPrincipal;
import com.cscc.ideahub.user.entity.User;
import com.cscc.ideahub.user.repository.UserRepository;
import java.time.Instant;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class IdeaService {

    private final IdeaRepository ideaRepository;
    private final UserRepository userRepository;

    public IdeaService(IdeaRepository ideaRepository, UserRepository userRepository) {
        this.ideaRepository = ideaRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<IdeaSummary> getPublicFeed(
            String search,
            Category category,
            IdeaSort sort,
            Long authorId,
            Long viewerId,
            Pageable pageable
    ) {
        if (authorId != null && authorId <= 0) {
            throw new BadRequestException("authorId must be greater than 0");
        }
        return ideaRepository.findPublicFeed(search, category, sort, authorId, viewerId, pageable);
    }

    @Transactional(readOnly = true)
    public IdeaDetail getIdeaDetail(Long ideaId, UserPrincipal viewer) {
        Idea idea = findVisibleIdea(ideaId, viewer);
        Long viewerId = viewer != null ? viewer.getId() : null;
        boolean canSeeReason = canViewPrivateDetails(idea, viewer);
        return ideaRepository.findDetailById(ideaId, viewerId, canSeeReason);
    }

    @Transactional
    public IdeaDetail createIdea(Long userId, IdeaRequest request) {
        User author = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException(ApiMessages.USER_NOT_FOUND));
        Idea idea = new Idea(author, request.title(), request.description(), request.category());
        Idea saved = ideaRepository.saveAndFlush(idea);
        return ideaRepository.findDetailById(saved.getId(), userId, true);
    }

    @Transactional(readOnly = true)
    public PageResponse<MyIdeaSummary> getMyIdeas(Long userId, IdeaStatus status, Pageable pageable) {
        return ideaRepository.findMyIdeas(userId, status, pageable);
    }

    @Transactional
    public IdeaDetail updateIdea(Long ideaId, UserPrincipal actor, IdeaRequest request) {
        Idea idea = findVisibleIdea(ideaId, actor);
        requireOwner(idea, actor, "Only the author can edit this idea");

        if (idea.getStatus() == IdeaStatus.ARCHIVED) {
            throw new ConflictException("Archived ideas cannot be edited");
        }

        idea.setTitle(request.title());
        idea.setDescription(request.description());
        idea.setCategory(request.category());

        if (idea.getStatus() == IdeaStatus.REJECTED) {
            idea.setStatus(IdeaStatus.PENDING);
            idea.setRejectionReason(null);
        } else if (idea.getStatus() == IdeaStatus.APPROVED) {
            idea.setStatus(IdeaStatus.PENDING);
            idea.setFeatured(false);
        }

        ideaRepository.saveAndFlush(idea);
        return ideaRepository.findDetailById(ideaId, actor.getId(), true);
    }

    @Transactional
    public void withdrawIdea(Long ideaId, UserPrincipal actor) {
        Idea idea = findVisibleIdea(ideaId, actor);
        requireOwner(idea, actor, "Only the author can withdraw this idea");

        switch (idea.getStatus()) {
            case PENDING, REJECTED -> ideaRepository.delete(idea);
            case APPROVED -> {
                idea.setStatus(IdeaStatus.ARCHIVED);
                idea.setFeatured(false);
                ideaRepository.saveAndFlush(idea);
            }
            case ARCHIVED -> throw new ConflictException("Idea is already archived");
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminIdeaSummary> getAdminIdeas(IdeaStatus status, String search, Pageable pageable) {
        return ideaRepository.findAdminIdeas(status, search, pageable);
    }

    @Transactional
    public IdeaDetail approveIdea(Long ideaId, Long adminId) {
        Idea idea = findIdeaOrThrow(ideaId);
        if (idea.getStatus() != IdeaStatus.PENDING) {
            throw new ConflictException("Only pending ideas can be approved");
        }
        idea.setStatus(IdeaStatus.APPROVED);
        idea.setRejectionReason(null);
        if (idea.getPublishedAt() == null) {
            idea.setPublishedAt(Instant.now());
        }
        ideaRepository.saveAndFlush(idea);
        return ideaRepository.findDetailById(ideaId, adminId, true);
    }

    @Transactional
    public IdeaDetail rejectIdea(Long ideaId, Long adminId, RejectIdeaRequest request) {
        Idea idea = findIdeaOrThrow(ideaId);
        if (idea.getStatus() != IdeaStatus.PENDING) {
            throw new ConflictException("Only pending ideas can be rejected");
        }
        idea.setStatus(IdeaStatus.REJECTED);
        idea.setRejectionReason(request.reason());
        ideaRepository.saveAndFlush(idea);
        return ideaRepository.findDetailById(ideaId, adminId, true);
    }

    @Transactional
    public IdeaDetail pinIdea(Long ideaId, Long adminId) {
        Idea idea = findIdeaOrThrow(ideaId);
        if (idea.getStatus() != IdeaStatus.APPROVED) {
            throw new ConflictException("Only approved ideas can be pinned");
        }
        if (!idea.isFeatured()) {
            idea.setFeatured(true);
            ideaRepository.saveAndFlush(idea);
        }
        return ideaRepository.findDetailById(ideaId, adminId, true);
    }

    @Transactional
    public IdeaDetail unpinIdea(Long ideaId, Long adminId) {
        Idea idea = findIdeaOrThrow(ideaId);
        if (idea.getStatus() != IdeaStatus.APPROVED) {
            throw new ConflictException("Only approved ideas can be unpinned");
        }
        if (idea.isFeatured()) {
            idea.setFeatured(false);
            ideaRepository.saveAndFlush(idea);
        }
        return ideaRepository.findDetailById(ideaId, adminId, true);
    }

    @Transactional
    public IdeaDetail archiveIdea(Long ideaId, Long adminId) {
        Idea idea = findIdeaOrThrow(ideaId);
        if (idea.getStatus() != IdeaStatus.APPROVED) {
            throw new ConflictException("Only approved ideas can be archived");
        }
        idea.setStatus(IdeaStatus.ARCHIVED);
        idea.setFeatured(false);
        ideaRepository.saveAndFlush(idea);
        return ideaRepository.findDetailById(ideaId, adminId, true);
    }

    @Transactional(readOnly = true)
    public Idea findVisibleIdea(Long ideaId, UserPrincipal viewer) {
        Idea idea = findIdeaOrThrow(ideaId);
        if (idea.getStatus() == IdeaStatus.APPROVED) {
            return idea;
        }
        if (canViewPrivateDetails(idea, viewer)) {
            return idea;
        }
        throw new NotFoundException(ApiMessages.IDEA_NOT_FOUND);
    }

    private Idea findIdeaOrThrow(Long ideaId) {
        return ideaRepository.findWithUserById(ideaId)
                .orElseThrow(() -> new NotFoundException(ApiMessages.IDEA_NOT_FOUND));
    }

    private static boolean canViewPrivateDetails(Idea idea, UserPrincipal viewer) {
        return viewer != null && (viewer.isAdmin() || isOwner(idea, viewer));
    }

    private static boolean isOwner(Idea idea, UserPrincipal user) {
        return user != null && idea.getUser().getId().equals(user.getId());
    }

    private static void requireOwner(Idea idea, UserPrincipal actor, String message) {
        if (!isOwner(idea, actor)) {
            throw new ForbiddenException(message);
        }
    }
}
