package com.cscc.ideahub;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.cscc.ideahub.common.BadRequestException;
import com.cscc.ideahub.common.NotFoundException;
import com.cscc.ideahub.user.service.AvatarStorage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class AvatarStorageTest {

    @TempDir
    Path tempDir;

    private AvatarStorage storage;

    @BeforeEach
    void setUp() {
        storage = new AvatarStorage(tempDir.toString());
    }

    @Test
    void saveStoresFileInsideBaseDirectoryWithServerGeneratedName() {
        String fileName = storage.save(7L, new byte[]{1, 2, 3});

        assertThat(fileName).startsWith("7-").endsWith(".jpg");
        assertThat(tempDir.resolve(fileName)).isRegularFile();
    }

    @Test
    void deleteIgnoresMissingNamesAndFiles() {
        storage.delete("7-missing.jpg");
        storage.delete(null);
        storage.delete("   ");
    }

    @Test
    void parentTraversalCanNeverEscapeTheBaseDirectory() throws IOException {
        Path outside = tempDir.getParent().resolve("outside-avatar.jpg");
        Files.write(outside, new byte[]{9});

        assertThatThrownBy(() -> storage.delete("../" + outside.getFileName()))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> storage.load("../" + outside.getFileName()))
                .isInstanceOf(BadRequestException.class);

        assertThat(outside).exists();
        Files.deleteIfExists(outside);
    }

    @Test
    void absolutePathsCanNeverEscapeTheBaseDirectory() {
        String outside = tempDir.getParent().resolve("absolute-avatar.jpg").toAbsolutePath().toString();

        assertThatThrownBy(() -> storage.load(outside))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void loadMissingFileThrowsNotFound() {
        assertThatThrownBy(() -> storage.load("7-missing.jpg")).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> storage.load(null)).isInstanceOf(NotFoundException.class);
    }
}
