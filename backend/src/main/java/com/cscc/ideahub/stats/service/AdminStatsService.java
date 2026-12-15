package com.cscc.ideahub.stats.service;

import com.cscc.ideahub.idea.entity.IdeaStatus;
import com.cscc.ideahub.idea.repository.IdeaRepository;
import com.cscc.ideahub.stats.dto.AdminStatsDto;
import com.cscc.ideahub.user.entity.Role;
import com.cscc.ideahub.user.repository.UserRepository;
import com.cscc.ideahub.vote.repository.VoteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminStatsService {

    private final IdeaRepository ideaRepository;
    private final UserRepository userRepository;
    private final VoteRepository voteRepository;

    public AdminStatsService(
            IdeaRepository ideaRepository,
            UserRepository userRepository,
            VoteRepository voteRepository
    ) {
        this.ideaRepository = ideaRepository;
        this.userRepository = userRepository;
        this.voteRepository = voteRepository;
    }

    @Transactional(readOnly = true)
    public AdminStatsDto getStats() {
        return new AdminStatsDto(
                ideaRepository.countByStatus(IdeaStatus.PENDING),
                ideaRepository.countByStatus(IdeaStatus.APPROVED),
                userRepository.countByRole(Role.MEMBER),
                voteRepository.count()
        );
    }
}
