package com.cscc.ideahub.idea;

import com.cscc.ideahub.common.PageResponse;
import com.cscc.ideahub.common.PaginationValidator;
import com.cscc.ideahub.security.CurrentUser;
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
public class AdminIdeaController {

    private final IdeaService ideaService;
    private final CurrentUser currentUser;

    public AdminIdeaController(IdeaService ideaService, CurrentUser currentUser) {
        this.ideaService = ideaService;
        this.currentUser = currentUser;
    }

    @GetMapping
    public PageResponse<AdminIdeaSummary> getIdeas(
            @RequestParam(defaultValue = "PENDING") IdeaStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Pageable pageable = PaginationValidator.toPageable(page, size);
        return ideaService.getAdminIdeas(status, pageable);
    }

    @PostMapping("/{id}/approve")
    public IdeaDetail approve(@PathVariable Long id) {
        return ideaService.approveIdea(id, currentUser.require().getId());
    }

    @PostMapping("/{id}/reject")
    public IdeaDetail reject(@PathVariable Long id, @Valid @RequestBody RejectIdeaRequest request) {
        return ideaService.rejectIdea(id, currentUser.require().getId(), request);
    }

    @PostMapping("/{id}/pin")
    public IdeaDetail pin(@PathVariable Long id) {
        return ideaService.pinIdea(id, currentUser.require().getId());
    }

    @PostMapping("/{id}/unpin")
    public IdeaDetail unpin(@PathVariable Long id) {
        return ideaService.unpinIdea(id, currentUser.require().getId());
    }

    @PostMapping("/{id}/archive")
    public IdeaDetail archive(@PathVariable Long id) {
        return ideaService.archiveIdea(id, currentUser.require().getId());
    }
}
