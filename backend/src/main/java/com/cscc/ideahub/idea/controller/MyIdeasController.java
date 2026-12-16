package com.cscc.ideahub.idea.controller;

import com.cscc.ideahub.common.PageResponse;
import com.cscc.ideahub.common.PaginationValidator;
import com.cscc.ideahub.idea.dto.MyIdeaSummary;
import com.cscc.ideahub.idea.entity.IdeaStatus;
import com.cscc.ideahub.idea.service.IdeaService;
import com.cscc.ideahub.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/me/ideas")
@Tag(name = "My Ideas")
public class MyIdeasController {

    private final IdeaService ideaService;
    private final CurrentUser currentUser;

    public MyIdeasController(IdeaService ideaService, CurrentUser currentUser) {
        this.ideaService = ideaService;
        this.currentUser = currentUser;
    }

    @GetMapping
    @Operation(summary = "List the current user's ideas")
    @ApiResponse(responseCode = "401", description = "Not authenticated")
    public PageResponse<MyIdeaSummary> getMyIdeas(
            @RequestParam(required = false) IdeaStatus status,
            @RequestParam(defaultValue = PaginationValidator.DEFAULT_PAGE_VALUE) int page,
            @RequestParam(defaultValue = PaginationValidator.DEFAULT_SIZE_VALUE) int size
    ) {
        Pageable pageable = PaginationValidator.toPageable(page, size);
        return ideaService.getMyIdeas(currentUser.require().getId(), status, pageable);
    }
}
