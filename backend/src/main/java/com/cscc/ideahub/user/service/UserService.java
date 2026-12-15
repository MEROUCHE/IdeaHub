package com.cscc.ideahub.user.service;

import com.cscc.ideahub.common.AvatarUrlResolver;
import com.cscc.ideahub.common.ConflictException;
import com.cscc.ideahub.common.NotFoundException;
import com.cscc.ideahub.idea.entity.IdeaStatus;
import com.cscc.ideahub.idea.repository.IdeaRepository;
import com.cscc.ideahub.user.dto.LoginRequest;
import com.cscc.ideahub.user.dto.ProfileDto;
import com.cscc.ideahub.user.dto.PublicProfileDto;
import com.cscc.ideahub.user.dto.RegisterRequest;
import com.cscc.ideahub.user.dto.UpdateProfileRequest;
import com.cscc.ideahub.user.dto.UserDto;
import com.cscc.ideahub.user.entity.Role;
import com.cscc.ideahub.user.entity.User;
import com.cscc.ideahub.user.repository.UserRepository;
import com.cscc.ideahub.vote.repository.VoteRepository;
import java.util.Locale;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final IdeaRepository ideaRepository;
    private final VoteRepository voteRepository;
    private final PasswordEncoder passwordEncoder;
    private final AvatarUrlResolver avatarUrls;

    public UserService(
            UserRepository userRepository,
            IdeaRepository ideaRepository,
            VoteRepository voteRepository,
            PasswordEncoder passwordEncoder,
            AvatarUrlResolver avatarUrls
    ) {
        this.userRepository = userRepository;
        this.ideaRepository = ideaRepository;
        this.voteRepository = voteRepository;
        this.passwordEncoder = passwordEncoder;
        this.avatarUrls = avatarUrls;
    }

    @Transactional
    public UserDto register(RegisterRequest request) {
        if (userRepository.existsByUsernameIgnoreCase(request.username())) {
            throw new ConflictException("Username is already taken");
        }
        String normalizedEmail = request.email().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("Email is already registered");
        }

        User user = new User(
                request.username(),
                normalizedEmail,
                passwordEncoder.encode(request.password()),
                request.fullName(),
                Role.MEMBER
        );

        try {
            User saved = userRepository.saveAndFlush(user);
            return UserDto.from(saved, avatarUrls.resolve(saved));
        } catch (DataIntegrityViolationException ex) {
            throw mapUniqueViolation(ex);
        }
    }

    @Transactional(readOnly = true)
    public UserDto authenticate(LoginRequest request) {
        User user = userRepository.findByUsernameIgnoreCase(request.identifier())
                .or(() -> userRepository.findByEmailIgnoreCase(request.identifier()))
                .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid credentials");
        }
        return UserDto.from(user, avatarUrls.resolve(user));
    }

    @Transactional(readOnly = true)
    public UserDto getCurrentUser(Long userId) {
        User user = findUser(userId);
        return UserDto.from(user, avatarUrls.resolve(user));
    }

    @Transactional(readOnly = true)
    public ProfileDto getProfile(Long userId) {
        User user = findUser(userId);
        return ProfileDto.from(user, avatarUrls.resolve(user));
    }

    @Transactional(readOnly = true)
    public PublicProfileDto getPublicProfile(Long userId) {
        User user = findUser(userId);
        long publishedIdeas = ideaRepository.countByUserIdAndStatus(userId, IdeaStatus.APPROVED);
        long votesReceived = voteRepository.countVotesForAuthorIdeas(userId, IdeaStatus.APPROVED);
        return new PublicProfileDto(
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                user.getBio(),
                avatarUrls.resolve(user),
                user.getRole(),
                user.getCreatedAt(),
                publishedIdeas,
                votesReceived
        );
    }

    @Transactional
    public ProfileDto updateProfile(Long userId, UpdateProfileRequest request) {
        User user = findUser(userId);
        userRepository.findByUsernameIgnoreCase(request.username())
                .filter(existing -> !existing.getId().equals(userId))
                .ifPresent(existing -> {
                    throw new ConflictException("Username is already taken");
                });

        user.setUsername(request.username());
        user.setFullName(request.fullName());
        user.setBio(request.bio());

        try {
            User saved = userRepository.saveAndFlush(user);
            return ProfileDto.from(saved, avatarUrls.resolve(saved));
        } catch (DataIntegrityViolationException ex) {
            throw mapUniqueViolation(ex);
        }
    }

    public User findUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found"));
    }

    private ConflictException mapUniqueViolation(DataIntegrityViolationException ex) {
        String message = ex.getMostSpecificCause() != null ? ex.getMostSpecificCause().getMessage() : "";
        if (message != null && message.contains("ux_users_email")) {
            return new ConflictException("Email is already registered");
        }
        if (message != null && message.contains("ux_users_username")) {
            return new ConflictException("Username is already taken");
        }
        return new ConflictException("Username or email is already in use");
    }
}
