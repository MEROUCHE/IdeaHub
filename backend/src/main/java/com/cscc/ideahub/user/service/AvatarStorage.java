package com.cscc.ideahub.user.service;

import com.cscc.ideahub.common.ApiMessages;
import com.cscc.ideahub.common.BadRequestException;
import com.cscc.ideahub.common.NotFoundException;
import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class AvatarStorage {

    private static final Logger log = LoggerFactory.getLogger(AvatarStorage.class);

    private final Path baseDir;

    public AvatarStorage(@Value("${app.avatar.dir:./data/avatars}") String directory) {
        this.baseDir = Paths.get(directory).toAbsolutePath().normalize();
    }

    @PostConstruct
    void initialize() {
        try {
            Files.createDirectories(baseDir);
        } catch (IOException ex) {
            throw new UncheckedIOException("Could not create avatar directory " + baseDir, ex);
        }
    }

    public String save(Long userId, byte[] content) {
        String fileName = userId + "-" + UUID.randomUUID() + ".jpg";
        try {
            Files.write(resolve(fileName), content);
        } catch (IOException ex) {
            throw new UncheckedIOException("Could not store the avatar file", ex);
        }
        return fileName;
    }

    public void delete(String fileName) {
        if (fileName == null || fileName.isBlank()) {
            return;
        }
        try {
            Files.deleteIfExists(resolve(fileName));
        } catch (IOException ex) {
            log.warn("Could not delete avatar file {}", fileName, ex);
        }
    }

    public byte[] load(String fileName) {
        if (fileName == null || fileName.isBlank()) {
            throw new NotFoundException(ApiMessages.AVATAR_NOT_FOUND);
        }
        Path path = resolve(fileName);
        if (!Files.isRegularFile(path)) {
            throw new NotFoundException(ApiMessages.AVATAR_NOT_FOUND);
        }
        try {
            return Files.readAllBytes(path);
        } catch (IOException ex) {
            throw new UncheckedIOException("Could not read the avatar file", ex);
        }
    }

    private Path resolve(String fileName) {
        Path resolved = baseDir.resolve(fileName).normalize();
        if (!resolved.startsWith(baseDir)) {
            throw new BadRequestException("Invalid avatar file name");
        }
        return resolved;
    }
}
