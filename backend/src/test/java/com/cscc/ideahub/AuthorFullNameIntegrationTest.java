package com.cscc.ideahub;

import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.cscc.ideahub.user.entity.Role;
import com.cscc.ideahub.user.repository.UserRepository;
import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

class AuthorFullNameIntegrationTest extends AbstractIntegrationTest {

    private static final String ADMIN_PASSWORD = "test-admin-password-123";
    private static final String MEMBER_PASSWORD = "Password123!";
    private static final String VALID_DESCRIPTION = "A detailed description that satisfies the validation minimum length.";

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void cleanNonAdminUsers() {
        userRepository.findAll().stream()
                .filter(user -> user.getRole() != Role.ADMIN)
                .forEach(userRepository::delete);
    }

    @Test
    void fullNameAppearsInFeedDetailCommentsAndAdminLists() throws Exception {
        Cookie owner = registerAndLogin("fullname_owner", "fullname_owner@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        mockMvc.perform(put("/api/profile").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "fullname_owner",
                                  "fullName": "Full Name Owner"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Full Name Owner"));

        long ideaId = createIdea(owner, "Full name idea");
        approve(admin, ideaId);
        createComment(owner, ideaId, "Full name comment");

        mockMvc.perform(get("/api/ideas").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].author.fullName").value("Full Name Owner"))
                .andExpect(jsonPath("$.content[0].author.email").doesNotExist())
                .andExpect(jsonPath("$.content[0].author.passwordHash").doesNotExist());

        mockMvc.perform(get("/api/ideas/" + ideaId).contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.author.fullName").value("Full Name Owner"))
                .andExpect(jsonPath("$.author.email").doesNotExist())
                .andExpect(jsonPath("$.author.passwordHash").doesNotExist());

        mockMvc.perform(get("/api/ideas/" + ideaId + "/comments").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].author.fullName").value("Full Name Owner"))
                .andExpect(jsonPath("$.content[0].author.email").doesNotExist())
                .andExpect(jsonPath("$.content[0].author.passwordHash").doesNotExist());

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("status", "APPROVED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].author.fullName").value("Full Name Owner"))
                .andExpect(jsonPath("$.content[0].author.email").doesNotExist())
                .andExpect(jsonPath("$.content[0].author.passwordHash").doesNotExist());

        mockMvc.perform(get("/api/admin/comments").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].author.fullName").value("Full Name Owner"))
                .andExpect(jsonPath("$.content[0].author.email").doesNotExist())
                .andExpect(jsonPath("$.content[0].author.passwordHash").doesNotExist());
    }

    @Test
    void fullNameIsNullWhenNotSet() throws Exception {
        Cookie owner = registerAndLogin("fullname_absent", "fullname_absent@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        long ideaId = createIdea(owner, "No full name idea");
        approve(admin, ideaId);
        createComment(owner, ideaId, "No full name comment");

        mockMvc.perform(get("/api/ideas").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].author.fullName").value(nullValue()));

        mockMvc.perform(get("/api/ideas/" + ideaId).contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.author.fullName").value(nullValue()));

        mockMvc.perform(get("/api/ideas/" + ideaId + "/comments").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].author.fullName").value(nullValue()));

        mockMvc.perform(get("/api/admin/ideas").contextPath("/api").cookie(admin)
                        .param("status", "APPROVED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].author.fullName").value(nullValue()));

        mockMvc.perform(get("/api/admin/comments").contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].author.fullName").value(nullValue()));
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

    private void createComment(Cookie author, long ideaId, String content) throws Exception {
        mockMvc.perform(post("/api/ideas/" + ideaId + "/comments").contextPath("/api").cookie(author)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"content": "%s"}
                                """.formatted(content)))
                .andExpect(status().isCreated());
    }
}
