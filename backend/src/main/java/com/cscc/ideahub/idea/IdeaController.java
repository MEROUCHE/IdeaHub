package com.cscc.ideahub.idea;

import com.cscc.ideahub.common.PageResponse;
import com.cscc.ideahub.common.PaginationValidator;
import com.cscc.ideahub.security.CurrentUser;
import com.cscc.ideahub.security.UserPrincipal;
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
public class IdeaController {

    private final IdeaService ideaService;
    private final CurrentUser currentUser;

    public IdeaController(IdeaService ideaService, CurrentUser currentUser) {
        this.ideaService = ideaService;
        this.currentUser = currentUser;
    }

    @GetMapping
    public PageResponse<IdeaSummary> getFeed(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Category category,
            @RequestParam(defaultValue = "recent") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Pageable pageable = PaginationValidator.toPageable(page, size);
        Long viewerId = currentUser.getOptional().map(UserPrincipal::getId).orElse(null);
        return ideaService.getPublicFeed(search, category, IdeaSort.fromParam(sort), viewerId, pageable);
    }

    @GetMapping("/{id}")
    public IdeaDetail getIdea(@PathVariable Long id) {
        UserPrincipal viewer = currentUser.getOptional().orElse(null);
        return ideaService.getIdeaDetail(id, viewer);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public IdeaDetail createIdea(@Valid @RequestBody IdeaRequest request) {
        return ideaService.createIdea(currentUser.require().getId(), request);
    }

    @PutMapping("/{id}")
    public IdeaDetail updateIdea(@PathVariable Long id, @Valid @RequestBody IdeaRequest request) {
        return ideaService.updateIdea(id, currentUser.require(), request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void withdrawIdea(@PathVariable Long id) {
        ideaService.withdrawIdea(id, currentUser.require());
    }
}
