package com.cscc.ideahub.comment.controller;

import com.cscc.ideahub.comment.dto.AdminCommentDto;
import com.cscc.ideahub.comment.service.CommentService;
import com.cscc.ideahub.common.PageResponse;
import com.cscc.ideahub.common.PaginationValidator;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/comments")
@Tag(name = "Admin Comments")
public class AdminCommentController {

    private final CommentService commentService;

    public AdminCommentController(CommentService commentService) {
        this.commentService = commentService;
    }

    @GetMapping
    @Operation(summary = "List comments across all ideas for moderation")
    @ApiResponse(responseCode = "403", description = "Admin access required")
    public PageResponse<AdminCommentDto> getComments(
            @RequestParam(defaultValue = PaginationValidator.DEFAULT_PAGE_VALUE) int page,
            @RequestParam(defaultValue = PaginationValidator.DEFAULT_SIZE_VALUE) int size
    ) {
        Pageable pageable = PaginationValidator.toPageable(page, size);
        return commentService.getAdminComments(pageable);
    }
}
