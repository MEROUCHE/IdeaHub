package com.cscc.ideahub.idea.controller;

import com.cscc.ideahub.common.PageResponse;
import com.cscc.ideahub.common.PaginationValidator;
import com.cscc.ideahub.idea.dto.IdeaDetail;
import com.cscc.ideahub.idea.dto.IdeaRequest;
import com.cscc.ideahub.idea.dto.IdeaSort;
import com.cscc.ideahub.idea.dto.IdeaSummary;
import com.cscc.ideahub.idea.entity.Category;
import com.cscc.ideahub.idea.service.IdeaService;
import com.cscc.ideahub.security.CurrentUser;
import com.cscc.ideahub.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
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
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/ideas")
@Tag(name = "Ideas")
public class IdeaController {

    private final IdeaService ideaService;
    private final CurrentUser currentUser;

    public IdeaController(IdeaService ideaService, CurrentUser currentUser) {
        this.ideaService = ideaService;
        this.currentUser = currentUser;
    }

    @GetMapping
    @Operation(summary = "List approved ideas")
    @ApiResponse(responseCode = "400", description = "Invalid query parameter")
    public PageResponse<IdeaSummary> getFeed(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Category category,
            @RequestParam(defaultValue = "recent") String sort,
            @Parameter(description = "Only return approved ideas by this author")
            @RequestParam(required = false) Long authorId,
            @RequestParam(defaultValue = PaginationValidator.DEFAULT_PAGE_VALUE) int page,
            @RequestParam(defaultValue = PaginationValidator.DEFAULT_SIZE_VALUE) int size
    ) {
        Pageable pageable = PaginationValidator.toPageable(page, size);
        Long viewerId = currentUser.getOptional().map(UserPrincipal::getId).orElse(null);
        return ideaService.getPublicFeed(
                search, category, IdeaSort.fromParam(sort), authorId, viewerId, pageable);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get an idea by id")
    @ApiResponse(responseCode = "404", description = "Idea not found or not visible")
    public IdeaDetail getIdea(@PathVariable Long id) {
        UserPrincipal viewer = currentUser.getOptional().orElse(null);
        return ideaService.getIdeaDetail(id, viewer);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Submit a new idea")
    @ApiResponses({
            @ApiResponse(responseCode = "400", description = "Invalid input"),
            @ApiResponse(responseCode = "401", description = "Not authenticated")
    })
    public IdeaDetail createIdea(@Valid @RequestBody IdeaRequest request) {
        return ideaService.createIdea(currentUser.require().getId(), request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update an idea")
    @ApiResponses({
            @ApiResponse(responseCode = "403", description = "Not the idea owner"),
            @ApiResponse(responseCode = "404", description = "Idea not found"),
            @ApiResponse(responseCode = "409", description = "Idea cannot be edited in its current state")
    })
    public IdeaDetail updateIdea(@PathVariable Long id, @Valid @RequestBody IdeaRequest request) {
        return ideaService.updateIdea(id, currentUser.require(), request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Withdraw an idea")
    @ApiResponses({
            @ApiResponse(responseCode = "403", description = "Not the idea owner"),
            @ApiResponse(responseCode = "404", description = "Idea not found")
    })
    public void withdrawIdea(@PathVariable Long id) {
        ideaService.withdrawIdea(id, currentUser.require());
    }
}
