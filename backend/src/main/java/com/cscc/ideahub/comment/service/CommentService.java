package com.cscc.ideahub.comment.service;

import com.cscc.ideahub.comment.dto.AdminCommentDto;
import com.cscc.ideahub.comment.dto.CommentDto;
import com.cscc.ideahub.comment.dto.CommentRequest;
import com.cscc.ideahub.comment.entity.Comment;
import com.cscc.ideahub.comment.repository.CommentRepository;
import com.cscc.ideahub.common.AvatarUrlResolver;
import com.cscc.ideahub.common.ConflictException;
import com.cscc.ideahub.common.ForbiddenException;
import com.cscc.ideahub.common.NotFoundException;
import com.cscc.ideahub.common.PageResponse;
import com.cscc.ideahub.idea.entity.Idea;
import com.cscc.ideahub.idea.entity.IdeaStatus;
import com.cscc.ideahub.idea.repository.IdeaRepository;
import com.cscc.ideahub.idea.service.IdeaService;
import com.cscc.ideahub.security.UserPrincipal;
import com.cscc.ideahub.user.dto.AuthorDto;
import com.cscc.ideahub.user.entity.User;
import com.cscc.ideahub.user.repository.UserRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CommentService {

    private final CommentRepository commentRepository;
    private final IdeaRepository ideaRepository;
    private final IdeaService ideaService;
    private final UserRepository userRepository;
    private final AvatarUrlResolver avatarUrls;

    public CommentService(
            CommentRepository commentRepository,
            IdeaRepository ideaRepository,
            IdeaService ideaService,
            UserRepository userRepository,
            AvatarUrlResolver avatarUrls
    ) {
        this.commentRepository = commentRepository;
        this.ideaRepository = ideaRepository;
        this.ideaService = ideaService;
        this.userRepository = userRepository;
        this.avatarUrls = avatarUrls;
    }

    @Transactional(readOnly = true)
    public PageResponse<CommentDto> getComments(Long ideaId, UserPrincipal viewer, Pageable pageable) {
        ideaService.findVisibleIdea(ideaId, viewer);
        return PageResponse.from(
                commentRepository.findByIdeaIdOrderByCreatedAtAscIdAsc(ideaId, pageable)
                        .map(this::toDto)
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminCommentDto> getAdminComments(Pageable pageable) {
        return PageResponse.from(
                commentRepository.findAllByOrderByCreatedAtDescIdDesc(pageable)
                        .map(this::toAdminDto)
        );
    }

    @Transactional
    public CommentDto createComment(Long ideaId, UserPrincipal author, CommentRequest request) {
        Idea idea = ideaRepository.findById(ideaId)
                .orElseThrow(() -> new NotFoundException("Idea not found"));
        if (idea.getStatus() == IdeaStatus.ARCHIVED) {
            throw new ConflictException("Archived ideas cannot receive new comments");
        }
        if (idea.getStatus() != IdeaStatus.APPROVED) {
            throw new NotFoundException("Idea not found");
        }
        User user = userRepository.findById(author.getId())
                .orElseThrow(() -> new NotFoundException("User not found"));
        Comment saved = commentRepository.saveAndFlush(new Comment(user, idea, request.content()));
        return toDto(saved);
    }

    @Transactional
    public CommentDto updateComment(Long commentId, UserPrincipal actor, CommentRequest request) {
        Comment comment = findComment(commentId);
        if (!comment.getUser().getId().equals(actor.getId())) {
            throw new ForbiddenException("Only the author can edit this comment");
        }
        comment.setContent(request.content());
        commentRepository.saveAndFlush(comment);
        return toDto(comment);
    }

    @Transactional
    public void deleteComment(Long commentId, UserPrincipal actor) {
        Comment comment = findComment(commentId);
        boolean owner = comment.getUser().getId().equals(actor.getId());
        if (!owner && !actor.isAdmin()) {
            throw new ForbiddenException("You do not have permission to delete this comment");
        }
        commentRepository.delete(comment);
    }

    private Comment findComment(Long commentId) {
        return commentRepository.findWithUserById(commentId)
                .orElseThrow(() -> new NotFoundException("Comment not found"));
    }

    private CommentDto toDto(Comment comment) {
        User author = comment.getUser();
        return new CommentDto(
                comment.getId(),
                comment.getContent(),
                new AuthorDto(author.getId(), author.getUsername(), author.getFullName(), avatarUrls.resolve(author)),
                comment.getCreatedAt(),
                comment.getUpdatedAt()
        );
    }

    private AdminCommentDto toAdminDto(Comment comment) {
        User author = comment.getUser();
        Idea idea = comment.getIdea();
        return new AdminCommentDto(
                comment.getId(),
                comment.getContent(),
                new AuthorDto(author.getId(), author.getUsername(), author.getFullName(), avatarUrls.resolve(author)),
                idea.getId(),
                idea.getTitle(),
                idea.getStatus(),
                comment.getCreatedAt(),
                comment.getUpdatedAt()
        );
    }
}
