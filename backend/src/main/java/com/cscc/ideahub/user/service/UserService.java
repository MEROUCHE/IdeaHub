package com.cscc.ideahub.user.service;

import com.cscc.ideahub.common.ApiMessages;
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

    private static final String INVALID_CREDENTIALS = "Invalid credentials";
    private static final String USERNAME_TAKEN = "Username is already taken";
    private static final String EMAIL_REGISTERED = "Email is already registered";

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
            throw new ConflictException(USERNAME_TAKEN);
        }
        String normalizedEmail = request.email().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException(EMAIL_REGISTERED);
        }

        User user = new User(
                request.username(),
                normalizedEmail,
                passwordEncoder.encode(request.password()),
                request.fullName(),
                Role.MEMBER
        );

        try {
            return toUserDto(userRepository.saveAndFlush(user));
        } catch (DataIntegrityViolationException ex) {
            throw mapUniqueViolation(ex);
        }
    }

    @Transactional(readOnly = true)
    public UserDto authenticate(LoginRequest request) {
        User user = userRepository.findByUsernameIgnoreCase(request.identifier())
                .or(() -> userRepository.findByEmailIgnoreCase(request.identifier()))
                .orElseThrow(() -> new BadCredentialsException(INVALID_CREDENTIALS));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BadCredentialsException(INVALID_CREDENTIALS);
        }
        return toUserDto(user);
    }

    @Transactional(readOnly = true)
    public UserDto getCurrentUser(Long userId) {
        return toUserDto(findUser(userId));
    }

    @Transactional(readOnly = true)
    public ProfileDto getProfile(Long userId) {
        return toProfileDto(findUser(userId));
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
                    throw new ConflictException(USERNAME_TAKEN);
                });

        user.setUsername(request.username());
        user.setFullName(request.fullName());
        user.setBio(request.bio());

        try {
            return toProfileDto(userRepository.saveAndFlush(user));
        } catch (DataIntegrityViolationException ex) {
            throw mapUniqueViolation(ex);
        }
    }

    private User findUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException(ApiMessages.USER_NOT_FOUND));
    }

    private UserDto toUserDto(User user) {
        return UserDto.from(user, avatarUrls.resolve(user));
    }

    private ProfileDto toProfileDto(User user) {
        return ProfileDto.from(user, avatarUrls.resolve(user));
    }

    private ConflictException mapUniqueViolation(DataIntegrityViolationException ex) {
        Throwable cause = ex.getMostSpecificCause();
        String message = cause != null ? cause.getMessage() : null;
        if (message != null && message.contains("ux_users_email")) {
            return new ConflictException(EMAIL_REGISTERED);
        }
        if (message != null && message.contains("ux_users_username")) {
            return new ConflictException(USERNAME_TAKEN);
        }
        return new ConflictException("Username or email is already in use");
    }
}
