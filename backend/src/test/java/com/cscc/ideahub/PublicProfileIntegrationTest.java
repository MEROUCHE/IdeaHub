package com.cscc.ideahub;

import static org.assertj.core.api.Assertions.assertThat;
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

class PublicProfileIntegrationTest extends AbstractIntegrationTest {

    private static final String ADMIN_PASSWORD = "test-admin-password-123";
    private static final String MEMBER_PASSWORD = "Password123!";
    private static final String VALID_DESCRIPTION =
            "A detailed description that satisfies the validation minimum length.";

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void cleanNonAdminUsers() {
        userRepository.findAll().stream()
                .filter(user -> user.getRole() != Role.ADMIN)
                .forEach(userRepository::delete);
    }

    @Test
    void visitorReadsPublicProfileWithoutPrivateFields() throws Exception {
        Cookie owner = registerAndLogin("profile_public", "profile_public@example.com");

        mockMvc.perform(put("/api/profile").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "profile_public",
                                  "fullName": "Public Person",
                                  "bio": "Hello there"
                                }
                                """))
                .andExpect(status().isOk());

        long userId = userId("profile_public");
        MvcResult result = mockMvc.perform(get("/api/users/" + userId).contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(userId))
                .andExpect(jsonPath("$.username").value("profile_public"))
                .andExpect(jsonPath("$.fullName").value("Public Person"))
                .andExpect(jsonPath("$.bio").value("Hello there"))
                .andExpect(jsonPath("$.avatarUrl").isEmpty())
                .andExpect(jsonPath("$.role").value("MEMBER"))
                .andExpect(jsonPath("$.memberSince").isNotEmpty())
                .andExpect(jsonPath("$.publishedIdeas").value(0))
                .andExpect(jsonPath("$.votesReceived").value(0))
                .andExpect(jsonPath("$.email").doesNotExist())
                .andReturn();

        assertThat(result.getResponse().getContentAsString()).doesNotContain("email");
    }

    @Test
    void savedBioIsReturnedByProfileAndPublicProfile() throws Exception {
        Cookie owner = registerAndLogin("profile_bio", "profile_bio@example.com");
        String bio = "Building a repair cafe network";

        mockMvc.perform(put("/api/profile").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "profile_bio",
                                  "fullName": "Bio Owner",
                                  "bio": "Building a repair cafe network"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bio").value(bio));

        mockMvc.perform(get("/api/profile").contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bio").value(bio));

        mockMvc.perform(get("/api/users/" + userId("profile_bio")).contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bio").value(bio));
    }

    @Test
    void countsExcludePendingRejectedAndArchivedIdeas() throws Exception {
        Cookie owner = registerAndLogin("profile_counts", "profile_counts@example.com");
        Cookie voter = registerAndLogin("profile_voter", "profile_voter@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        long approvedA = createIdea(owner, "Counts approved A");
        long approvedB = createIdea(owner, "Counts approved B");
        createIdea(owner, "Counts pending");
        long rejected = createIdea(owner, "Counts rejected");
        long archived = createIdea(owner, "Counts archived");

        approve(admin, approvedA);
        approve(admin, approvedB);
        approve(admin, archived);
        reject(admin, rejected);

        vote(voter, approvedA);
        vote(voter, approvedB);
        vote(voter, archived);
        archive(admin, archived);

        mockMvc.perform(get("/api/users/" + userId("profile_counts")).contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.publishedIdeas").value(2))
                .andExpect(jsonPath("$.votesReceived").value(2));
    }

    @Test
    void unknownUserReturnsNotFound() throws Exception {
        mockMvc.perform(get("/api/users/999999999").contextPath("/api"))
                .andExpect(status().isNotFound());
    }

    @Test
    void feedFiltersByAuthorAndCombinesWithSearchSortPagingAndFeatured() throws Exception {
        Cookie authorOne = registerAndLogin("author_one", "author_one@example.com");
        Cookie authorTwo = registerAndLogin("author_two", "author_two@example.com");
        Cookie voter = registerAndLogin("author_voter", "author_voter@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        long oneA = createIdea(authorOne, "Author one alpha");
        long oneB = createIdea(authorOne, "Author one beta");
        createIdea(authorOne, "Author one pending");
        long twoA = createIdea(authorTwo, "Author two alpha");

        approve(admin, oneA);
        approve(admin, oneB);
        approve(admin, twoA);

        long authorOneId = userId("author_one");

        mockMvc.perform(get("/api/ideas").contextPath("/api")
                        .param("authorId", String.valueOf(authorOneId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.content[0].author.id").value(authorOneId))
                .andExpect(jsonPath("$.content[1].author.id").value(authorOneId));

        vote(voter, oneA);

        mockMvc.perform(get("/api/ideas").contextPath("/api")
                        .param("authorId", String.valueOf(authorOneId)).param("sort", "popular"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].id").value(oneA));

        mockMvc.perform(get("/api/ideas").contextPath("/api")
                        .param("authorId", String.valueOf(authorOneId)).param("search", "beta"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(oneB));

        mockMvc.perform(get("/api/ideas").contextPath("/api")
                        .param("authorId", String.valueOf(authorOneId)).param("search", "pending"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        mockMvc.perform(get("/api/ideas").contextPath("/api")
                        .param("authorId", String.valueOf(authorOneId))
                        .param("page", "0").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.totalPages").value(2));
        mockMvc.perform(get("/api/ideas").contextPath("/api")
                        .param("authorId", String.valueOf(authorOneId))
                        .param("page", "1").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1));

        pin(admin, oneA);
        mockMvc.perform(get("/api/ideas").contextPath("/api")
                        .param("authorId", String.valueOf(authorOneId)).param("sort", "recent"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(oneA))
                .andExpect(jsonPath("$.content[0].isFeatured").value(true));
    }

    @Test
    void invalidAuthorIdReturnsBadRequest() throws Exception {
        mockMvc.perform(get("/api/ideas").contextPath("/api").param("authorId", "0"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/ideas").contextPath("/api").param("authorId", "-3"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/ideas").contextPath("/api").param("authorId", "not-a-number"))
                .andExpect(status().isBadRequest());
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

    private void reject(Cookie admin, long ideaId) throws Exception {
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/reject").contextPath("/api").cookie(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reason": "Not suitable for the feed"}
                                """))
                .andExpect(status().isOk());
    }

    private void archive(Cookie admin, long ideaId) throws Exception {
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/archive").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
    }

    private void pin(Cookie admin, long ideaId) throws Exception {
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/pin").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
    }

    private void vote(Cookie voter, long ideaId) throws Exception {
        mockMvc.perform(put("/api/ideas/" + ideaId + "/vote").contextPath("/api").cookie(voter))
                .andExpect(status().isOk());
    }
}
