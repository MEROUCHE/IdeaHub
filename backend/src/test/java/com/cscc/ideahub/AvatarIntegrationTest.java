package com.cscc.ideahub;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.cscc.ideahub.user.entity.Role;
import com.cscc.ideahub.user.repository.UserRepository;
import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Stream;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

class AvatarIntegrationTest extends AbstractIntegrationTest {

    private static final String ADMIN_PASSWORD = "test-admin-password-123";
    private static final String MEMBER_PASSWORD = "Password123!";
    private static final String VALID_DESCRIPTION =
            "A detailed description that satisfies the validation minimum length.";

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void reset() throws IOException {
        userRepository.findAll().stream()
                .filter(user -> user.getRole() != Role.ADMIN)
                .forEach(userRepository::delete);
        for (Path file : avatarFiles()) {
            Files.deleteIfExists(file);
        }
    }

    @Test
    void jpegAndPngUploadsAreStoredAsSquareJpeg() throws Exception {
        Cookie member = registerAndLogin("avatar_formats", "avatar_formats@example.com");

        String jpegBody = upload(member, "photo.jpg", "image/jpeg", imageBytes("jpeg", 640, 480))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarUrl").isNotEmpty())
                .andReturn().getResponse().getContentAsString();
        assertSquareJpeg(JsonPath.read(jpegBody, "$.avatarUrl"));

        String pngBody = upload(member, "photo.png", "image/png", imageBytes("png", 300, 700))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertSquareJpeg(JsonPath.read(pngBody, "$.avatarUrl"));
    }

    @Test
    void invalidUploadsAreRejectedWithBadRequest() throws Exception {
        Cookie member = registerAndLogin("avatar_bad", "avatar_bad@example.com");
        byte[] text = "this is not an image".getBytes(StandardCharsets.UTF_8);
        byte[] svg = "<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>".getBytes(StandardCharsets.UTF_8);

        upload(member, "anim.gif", "image/gif", imageBytes("gif", 100, 100))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").isNotEmpty());
        upload(member, "vector.svg", "image/svg+xml", svg)
                .andExpect(status().isBadRequest());
        upload(member, "fake.png", "image/png", text)
                .andExpect(status().isBadRequest());
        upload(member, "empty.png", "image/png", new byte[0])
                .andExpect(status().isBadRequest());
        mockMvc.perform(multipart("/api/profile/avatar").contextPath("/api").cookie(member))
                .andExpect(status().isBadRequest());
        upload(member, "huge-dimensions.png", "image/png", imageBytes("png", 4097, 64))
                .andExpect(status().isBadRequest());
        upload(member, "too-small.png", "image/png", imageBytes("png", 32, 32))
                .andExpect(status().isBadRequest());
    }

    @Test
    void oversizedFileReturnsPayloadTooLarge() throws Exception {
        Cookie member = registerAndLogin("avatar_big", "avatar_big@example.com");

        upload(member, "big.jpg", "image/jpeg", new byte[2 * 1024 * 1024 + 1])
                .andExpect(status().isPayloadTooLarge())
                .andExpect(jsonPath("$.detail").isNotEmpty());
    }

    @Test
    void visitorsCannotUploadOrDelete() throws Exception {
        byte[] content = imageBytes("jpeg", 200, 200);
        MockMultipartFile file = new MockMultipartFile("file", "photo.jpg", "image/jpeg", content);

        mockMvc.perform(multipart("/api/profile/avatar").file(file).contextPath("/api"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(delete("/api/profile/avatar").contextPath("/api"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void replacingDeletesTheOldFileAndDeleteIsIdempotent() throws Exception {
        Cookie member = registerAndLogin("avatar_replace", "avatar_replace@example.com");

        upload(member, "one.jpg", "image/jpeg", imageBytes("jpeg", 200, 200))
                .andExpect(status().isOk());
        List<Path> firstFiles = avatarFiles();
        assertThat(firstFiles).hasSize(1);

        upload(member, "two.jpg", "image/jpeg", imageBytes("jpeg", 200, 200))
                .andExpect(status().isOk());
        List<Path> secondFiles = avatarFiles();
        assertThat(secondFiles).hasSize(1);
        assertThat(secondFiles.get(0).getFileName()).isNotEqualTo(firstFiles.get(0).getFileName());

        mockMvc.perform(delete("/api/profile/avatar").contextPath("/api").cookie(member))
                .andExpect(status().isNoContent());
        assertThat(avatarFiles()).isEmpty();
        mockMvc.perform(get("/api/profile").contextPath("/api").cookie(member))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarUrl").isEmpty());

        mockMvc.perform(delete("/api/profile/avatar").contextPath("/api").cookie(member))
                .andExpect(status().isNoContent());
    }

    @Test
    void avatarIsPublicWithCacheHeadersAndMissingPhotosReturnNotFound() throws Exception {
        Cookie member = registerAndLogin("avatar_headers", "avatar_headers@example.com");
        long userId = userId("avatar_headers");

        mockMvc.perform(get("/api/users/" + userId + "/avatar").contextPath("/api"))
                .andExpect(status().isNotFound());

        String body = upload(member, "photo.jpg", "image/jpeg", imageBytes("jpeg", 400, 400))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String avatarUrl = JsonPath.read(body, "$.avatarUrl");

        mockMvc.perform(get(avatarUrl).contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, MediaType.IMAGE_JPEG_VALUE))
                .andExpect(header().exists(HttpHeaders.ETAG))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("max-age=31536000")))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("public")))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, containsString("immutable")));

        mockMvc.perform(get("/api/users/999999999/avatar").contextPath("/api"))
                .andExpect(status().isNotFound());
    }

    @Test
    void avatarUrlAppearsInProfileFeedCommentsAndAdminListsAndVersionChanges() throws Exception {
        Cookie owner = registerAndLogin("avatar_lists", "avatar_lists@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        String firstBody = upload(owner, "first.jpg", "image/jpeg", imageBytes("jpeg", 300, 300))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String firstUrl = JsonPath.read(firstBody, "$.avatarUrl");

        mockMvc.perform(get("/api/profile").contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarUrl").value(firstUrl));

        Thread.sleep(5);
        String secondBody = upload(owner, "second.jpg", "image/jpeg", imageBytes("jpeg", 300, 300))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String secondUrl = JsonPath.read(secondBody, "$.avatarUrl");
        assertThat(secondUrl).isNotEqualTo(firstUrl);

        long ideaId = createIdea(owner, "Avatar list idea");
        approve(admin, ideaId);

        mockMvc.perform(get("/api/ideas").contextPath("/api").param("search", "Avatar list idea"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].author.avatarUrl").value(secondUrl));

        mockMvc.perform(post("/api/ideas/" + ideaId + "/comments").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"content": "Looking good"}
                                """))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/ideas/" + ideaId + "/comments").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].author.avatarUrl").value(secondUrl));

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("status", "APPROVED").param("search", "Avatar list idea"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].author.avatarUrl").value(secondUrl));

        mockMvc.perform(get("/api/admin/comments").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].author.avatarUrl").value(secondUrl));
    }

    private List<Path> avatarFiles() throws IOException {
        try (Stream<Path> files = Files.list(AVATAR_DIR)) {
            return files.filter(Files::isRegularFile).toList();
        }
    }

    private ResultActions upload(Cookie cookie, String fileName, String contentType, byte[] content)
            throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", fileName, contentType, content);
        return mockMvc.perform(multipart("/api/profile/avatar").file(file).contextPath("/api").cookie(cookie));
    }

    private void assertSquareJpeg(String avatarUrl) throws Exception {
        MvcResult result = mockMvc.perform(get(avatarUrl).contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, MediaType.IMAGE_JPEG_VALUE))
                .andReturn();
        byte[] content = result.getResponse().getContentAsByteArray();

        BufferedImage image = ImageIO.read(new ByteArrayInputStream(content));
        assertThat(image).isNotNull();
        assertThat(image.getWidth()).isEqualTo(256);
        assertThat(image.getHeight()).isEqualTo(256);

        try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(content))) {
            ImageReader reader = ImageIO.getImageReaders(input).next();
            try {
                assertThat(reader.getFormatName()).isEqualToIgnoringCase("jpeg");
            } finally {
                reader.dispose();
            }
        }
    }

    private static byte[] imageBytes(String format, int width, int height) throws IOException {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = image.createGraphics();
        try {
            graphics.setColor(new Color(30, 120, 200));
            graphics.fillRect(0, 0, width, height);
            graphics.setColor(Color.WHITE);
            graphics.fillOval(width / 4, height / 4, Math.max(1, width / 2), Math.max(1, height / 2));
        } finally {
            graphics.dispose();
        }
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(image, format, output);
        return output.toByteArray();
    }

    private long userId(String username) {
        return userRepository.findByUsernameIgnoreCase(username).orElseThrow().getId();
    }

    private Cookie registerAndLogin(String username, String email) throws Exception {
        mockMvc.perform(post("/api/auth/register").contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "%s",
                                  "email": "%s",
                                  "password": "%s"
                                }
                                """.formatted(username, email, MEMBER_PASSWORD)))
                .andExpect(status().isCreated());
        return login(username, MEMBER_PASSWORD);
    }

    private Cookie login(String identifier, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login").contextPath("/api")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "identifier": "%s",
                                  "password": "%s"
                                }
                                """.formatted(identifier, password)))
                .andExpect(status().isOk())
                .andReturn();
        return result.getResponse().getCookie("ideahub_token");
    }

    private long createIdea(Cookie owner, String title) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/ideas").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "%s",
                                  "description": "%s",
                                  "category": "PROJECT"
                                }
                                """.formatted(title, VALID_DESCRIPTION)))
                .andExpect(status().isCreated())
                .andReturn();
        Number id = JsonPath.read(result.getResponse().getContentAsString(), "$.id");
        return id.longValue();
    }

    private void approve(Cookie admin, long ideaId) throws Exception {
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/approve").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
    }
}
