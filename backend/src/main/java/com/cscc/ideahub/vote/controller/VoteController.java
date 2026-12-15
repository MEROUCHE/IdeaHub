package com.cscc.ideahub.vote.controller;

import com.cscc.ideahub.security.CurrentUser;
import com.cscc.ideahub.vote.dto.VoteResponse;
import com.cscc.ideahub.vote.service.VoteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/ideas/{id}/vote")
@Tag(name = "Votes")
public class VoteController {

    private final VoteService voteService;
    private final CurrentUser currentUser;

    public VoteController(VoteService voteService, CurrentUser currentUser) {
        this.voteService = voteService;
        this.currentUser = currentUser;
    }

    @PutMapping
    @Operation(summary = "Vote for an idea")
    @ApiResponses({
            @ApiResponse(responseCode = "404", description = "Idea not found or not votable"),
            @ApiResponse(responseCode = "409", description = "Idea is archived")
    })
    public VoteResponse vote(@PathVariable("id") Long ideaId) {
        return voteService.addVote(ideaId, currentUser.require().getId());
    }

    @DeleteMapping
    @Operation(summary = "Withdraw a vote")
    @ApiResponse(responseCode = "404", description = "Idea not found")
    public VoteResponse unvote(@PathVariable("id") Long ideaId) {
        return voteService.removeVote(ideaId, currentUser.require().getId());
    }
}
