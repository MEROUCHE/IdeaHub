package com.cscc.ideahub.idea;

import com.cscc.ideahub.common.PageResponse;
import com.cscc.ideahub.common.PaginationValidator;
import com.cscc.ideahub.security.CurrentUser;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/me/ideas")
public class MyIdeasController {

    private final IdeaService ideaService;
    private final CurrentUser currentUser;

    public MyIdeasController(IdeaService ideaService, CurrentUser currentUser) {
        this.ideaService = ideaService;
        this.currentUser = currentUser;
    }

    @GetMapping
    public PageResponse<MyIdeaSummary> getMyIdeas(
            @RequestParam(required = false) IdeaStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Pageable pageable = PaginationValidator.toPageable(page, size);
        return ideaService.getMyIdeas(currentUser.require().getId(), status, pageable);
    }
}
