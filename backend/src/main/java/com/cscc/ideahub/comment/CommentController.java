package com.cscc.ideahub.comment;

import com.cscc.ideahub.common.PageResponse;
import com.cscc.ideahub.common.PaginationValidator;
import com.cscc.ideahub.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CommentController {

    private final CommentService commentService;
    private final CurrentUser currentUser;

    public CommentController(CommentService commentService, CurrentUser currentUser) {
        this.commentService = commentService;
        this.currentUser = currentUser;
    }

    @GetMapping("/ideas/{ideaId}/comments")
    public PageResponse<CommentDto> getComments(
            @PathVariable Long ideaId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Pageable pageable = PaginationValidator.toPageable(page, size);
        return commentService.getComments(ideaId, currentUser.getOptional().orElse(null), pageable);
    }

    @PostMapping("/ideas/{ideaId}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    public CommentDto createComment(@PathVariable Long ideaId, @Valid @RequestBody CommentRequest request) {
        return commentService.createComment(ideaId, currentUser.require(), request);
    }

    @PutMapping("/comments/{id}")
    public CommentDto updateComment(@PathVariable Long id, @Valid @RequestBody CommentRequest request) {
        return commentService.updateComment(id, currentUser.require(), request);
    }

    @DeleteMapping("/comments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteComment(@PathVariable Long id) {
        commentService.deleteComment(id, currentUser.require());
    }
}
