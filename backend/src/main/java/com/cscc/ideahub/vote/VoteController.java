package com.cscc.ideahub.vote;

import com.cscc.ideahub.security.CurrentUser;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/ideas/{ideaId}/vote")
public class VoteController {

    private final VoteService voteService;
    private final CurrentUser currentUser;

    public VoteController(VoteService voteService, CurrentUser currentUser) {
        this.voteService = voteService;
        this.currentUser = currentUser;
    }

    @PutMapping
    public VoteResponse vote(@PathVariable Long ideaId) {
        return voteService.addVote(ideaId, currentUser.require().getId());
    }

    @DeleteMapping
    public VoteResponse unvote(@PathVariable Long ideaId) {
        return voteService.removeVote(ideaId, currentUser.require().getId());
    }
}
