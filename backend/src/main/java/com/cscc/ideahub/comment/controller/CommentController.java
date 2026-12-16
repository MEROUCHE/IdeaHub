package com.cscc.ideahub.comment.controller;

import com.cscc.ideahub.comment.dto.CommentDto;
import com.cscc.ideahub.comment.dto.CommentRequest;
import com.cscc.ideahub.comment.service.CommentService;
import com.cscc.ideahub.common.PageResponse;
import com.cscc.ideahub.common.PaginationValidator;
import com.cscc.ideahub.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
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
@Tag(name = "Comments")
public class CommentController {

    private final CommentService commentService;
    private final CurrentUser currentUser;

    public CommentController(CommentService commentService, CurrentUser currentUser) {
        this.commentService = commentService;
        this.currentUser = currentUser;
    }

    @GetMapping("/ideas/{id}/comments")
    @Operation(summary = "List comments on an idea")
    @ApiResponse(responseCode = "404", description = "Idea not found or not visible")
    public PageResponse<CommentDto> getComments(
            @PathVariable("id") Long ideaId,
            @RequestParam(defaultValue = PaginationValidator.DEFAULT_PAGE_VALUE) int page,
            @RequestParam(defaultValue = PaginationValidator.DEFAULT_SIZE_VALUE) int size
    ) {
        Pageable pageable = PaginationValidator.toPageable(page, size);
        return commentService.getComments(ideaId, currentUser.getOptional().orElse(null), pageable);
    }

    @PostMapping("/ideas/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Add a comment to an idea")
    @ApiResponses({
            @ApiResponse(responseCode = "400", description = "Invalid input"),
            @ApiResponse(responseCode = "404", description = "Idea not found or not commentable"),
            @ApiResponse(responseCode = "409", description = "Idea is archived")
    })
    public CommentDto createComment(@PathVariable("id") Long ideaId, @Valid @RequestBody CommentRequest request) {
        return commentService.createComment(ideaId, currentUser.require(), request);
    }

    @PutMapping("/comments/{id}")
    @Operation(summary = "Edit a comment")
    @ApiResponses({
            @ApiResponse(responseCode = "403", description = "Not the comment author"),
            @ApiResponse(responseCode = "404", description = "Comment not found")
    })
    public CommentDto updateComment(@PathVariable Long id, @Valid @RequestBody CommentRequest request) {
        return commentService.updateComment(id, currentUser.require(), request);
    }

    @DeleteMapping("/comments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete a comment")
    @ApiResponses({
            @ApiResponse(responseCode = "403", description = "Not the comment author or an admin"),
            @ApiResponse(responseCode = "404", description = "Comment not found")
    })
    public void deleteComment(@PathVariable Long id) {
        commentService.deleteComment(id, currentUser.require());
    }
}
