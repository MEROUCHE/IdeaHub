package com.cscc.ideahub.idea.controller;

import com.cscc.ideahub.common.PageResponse;
import com.cscc.ideahub.common.PaginationValidator;
import com.cscc.ideahub.idea.dto.AdminIdeaSummary;
import com.cscc.ideahub.idea.dto.IdeaDetail;
import com.cscc.ideahub.idea.dto.RejectIdeaRequest;
import com.cscc.ideahub.idea.service.IdeaService;
import com.cscc.ideahub.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/admin/ideas")
@Tag(name = "Admin Ideas")
public class AdminIdeaController {

    private final IdeaService ideaService;
    private final CurrentUser currentUser;

    public AdminIdeaController(IdeaService ideaService, CurrentUser currentUser) {
        this.ideaService = ideaService;
        this.currentUser = currentUser;
    }

    @GetMapping
    @Operation(
            summary = "List ideas by status for moderation",
            description = "Filters by status (case-insensitive) and optionally searches title, author username, "
                    + "or author full name."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "400", description = "Invalid status or pagination parameters"),
            @ApiResponse(responseCode = "403", description = "Admin access required")
    })
    public PageResponse<AdminIdeaSummary> getIdeas(
            @Parameter(description = "PENDING, APPROVED, REJECTED, ARCHIVED, or ALL (case-insensitive)")
            @RequestParam(defaultValue = "PENDING") String status,
            @Parameter(description = "Case-insensitive search over title, author username, and author full name")
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = PaginationValidator.DEFAULT_PAGE_VALUE) int page,
            @RequestParam(defaultValue = PaginationValidator.DEFAULT_SIZE_VALUE) int size
    ) {
        AdminIdeaStatusFilter filter = AdminIdeaStatusFilter.parse(status);
        Pageable pageable = PaginationValidator.toPageable(page, size);
        return ideaService.getAdminIdeas(filter.toStatus(), search, pageable);
    }

    @PostMapping("/{id}/approve")
    @Operation(summary = "Approve a pending idea")
    @ApiResponses({
            @ApiResponse(responseCode = "404", description = "Idea not found"),
            @ApiResponse(responseCode = "409", description = "Invalid status transition")
    })
    public IdeaDetail approve(@PathVariable Long id) {
        return ideaService.approveIdea(id, currentUser.require().getId());
    }

    @PostMapping("/{id}/reject")
    @Operation(summary = "Reject a pending idea with a reason")
    @ApiResponses({
            @ApiResponse(responseCode = "400", description = "Invalid input"),
            @ApiResponse(responseCode = "404", description = "Idea not found"),
            @ApiResponse(responseCode = "409", description = "Invalid status transition")
    })
    public IdeaDetail reject(@PathVariable Long id, @Valid @RequestBody RejectIdeaRequest request) {
        return ideaService.rejectIdea(id, currentUser.require().getId(), request);
    }

    @PostMapping("/{id}/pin")
    @Operation(summary = "Pin an approved idea")
    @ApiResponses({
            @ApiResponse(responseCode = "404", description = "Idea not found"),
            @ApiResponse(responseCode = "409", description = "Idea is not approved")
    })
    public IdeaDetail pin(@PathVariable Long id) {
        return ideaService.pinIdea(id, currentUser.require().getId());
    }

    @PostMapping("/{id}/unpin")
    @Operation(summary = "Unpin an approved idea")
    @ApiResponses({
            @ApiResponse(responseCode = "404", description = "Idea not found"),
            @ApiResponse(responseCode = "409", description = "Idea is not approved")
    })
    public IdeaDetail unpin(@PathVariable Long id) {
        return ideaService.unpinIdea(id, currentUser.require().getId());
    }

    @PostMapping("/{id}/archive")
    @Operation(summary = "Archive an approved idea")
    @ApiResponses({
            @ApiResponse(responseCode = "404", description = "Idea not found"),
            @ApiResponse(responseCode = "409", description = "Idea is not approved")
    })
    public IdeaDetail archive(@PathVariable Long id) {
        return ideaService.archiveIdea(id, currentUser.require().getId());
    }
}
