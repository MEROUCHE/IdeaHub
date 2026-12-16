package com.cscc.ideahub.user.service;

import com.cscc.ideahub.common.ApiMessages;
import com.cscc.ideahub.common.AvatarUrlResolver;
import com.cscc.ideahub.common.NotFoundException;
import com.cscc.ideahub.user.dto.ProfileDto;
import com.cscc.ideahub.user.entity.User;
import com.cscc.ideahub.user.repository.UserRepository;
import java.time.Instant;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class AvatarService {

    private final UserRepository userRepository;
    private final AvatarStorage storage;
    private final AvatarImageProcessor processor;
    private final AvatarUrlResolver avatarUrls;

    public AvatarService(
            UserRepository userRepository,
            AvatarStorage storage,
            AvatarImageProcessor processor,
            AvatarUrlResolver avatarUrls
    ) {
        this.userRepository = userRepository;
        this.storage = storage;
        this.processor = processor;
        this.avatarUrls = avatarUrls;
    }

    @Transactional
    public ProfileDto upload(Long userId, MultipartFile file) {
        User user = findUser(userId);
        byte[] jpeg = processor.process(file);
        String previousFile = user.getAvatarFile();
        String storedFile = storage.save(userId, jpeg);

        user.setAvatarFile(storedFile);
        user.setAvatarUpdatedAt(Instant.now());
        User saved = userRepository.saveAndFlush(user);

        storage.delete(previousFile);
        return ProfileDto.from(saved, avatarUrls.resolve(saved));
    }

    @Transactional
    public void delete(Long userId) {
        User user = findUser(userId);
        String previousFile = user.getAvatarFile();

        user.setAvatarFile(null);
        user.setAvatarUpdatedAt(null);
        userRepository.saveAndFlush(user);

        storage.delete(previousFile);
    }

    @Transactional(readOnly = true)
    public AvatarImage load(Long userId) {
        User user = findUser(userId);
        if (user.getAvatarFile() == null) {
            throw new NotFoundException(ApiMessages.AVATAR_NOT_FOUND);
        }
        byte[] content = storage.load(user.getAvatarFile());
        return new AvatarImage(content, quote(user.getAvatarFile()));
    }

    private User findUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException(ApiMessages.USER_NOT_FOUND));
    }

    private static String quote(String value) {
        return "\"" + value + "\"";
    }

    public record AvatarImage(byte[] content, String etag) {
    }
}
