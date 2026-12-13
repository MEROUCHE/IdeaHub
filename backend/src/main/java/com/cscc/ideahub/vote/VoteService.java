package com.cscc.ideahub.vote;

import com.cscc.ideahub.common.ConflictException;
import com.cscc.ideahub.common.NotFoundException;
import com.cscc.ideahub.idea.Idea;
import com.cscc.ideahub.idea.IdeaRepository;
import com.cscc.ideahub.idea.IdeaStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VoteService {

    private final IdeaRepository ideaRepository;
    private final VoteRepository voteRepository;

    public VoteService(IdeaRepository ideaRepository, VoteRepository voteRepository) {
        this.ideaRepository = ideaRepository;
        this.voteRepository = voteRepository;
    }

    @Transactional
    public VoteResponse addVote(Long ideaId, Long userId) {
        requireVotableIdea(ideaId, true);
        voteRepository.insertIfAbsent(userId, ideaId);
        return new VoteResponse(ideaId, voteRepository.countByIdeaId(ideaId), true);
    }

    @Transactional
    public VoteResponse removeVote(Long ideaId, Long userId) {
        requireVotableIdea(ideaId, false);
        voteRepository.deleteByUserIdAndIdeaId(userId, ideaId);
        return new VoteResponse(ideaId, voteRepository.countByIdeaId(ideaId), false);
    }

    private void requireVotableIdea(Long ideaId, boolean rejectArchived) {
        Idea idea = ideaRepository.findById(ideaId)
                .orElseThrow(() -> new NotFoundException("Idea not found"));
        if (idea.getStatus() == IdeaStatus.PENDING || idea.getStatus() == IdeaStatus.REJECTED) {
            throw new NotFoundException("Idea not found");
        }
        if (rejectArchived && idea.getStatus() == IdeaStatus.ARCHIVED) {
            throw new ConflictException("Archived ideas cannot receive new votes");
        }
    }
}
