package com.cscc.ideahub;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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

class IdeaFeedIntegrationTest extends AbstractIntegrationTest {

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
    void nonApprovedIdeasNeverAppearInPublicFeed() throws Exception {
        Cookie owner = registerAndLogin("feed_hidden", "feed_hidden@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        createIdea(owner, "Still pending", VALID_DESCRIPTION, "PROJECT");
        long rejected = createIdea(owner, "Rejected idea", VALID_DESCRIPTION, "EVENT");
        long archived = createIdea(owner, "Archived idea", VALID_DESCRIPTION, "OTHER");

        reject(admin, rejected);
        approve(admin, archived);
        archive(admin, archived);

        mockMvc.perform(get("/api/ideas").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0))
                .andExpect(jsonPath("$.content").isEmpty());
    }

    @Test
    void pendingIdeaDetailIsHiddenFromVisitorsButVisibleToOwnerAndAdmin() throws Exception {
        Cookie owner = registerAndLogin("feed_detail", "feed_detail@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Private until approved", VALID_DESCRIPTION, "PROJECT");

        mockMvc.perform(get("/api/ideas/" + ideaId).contextPath("/api"))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/ideas/" + ideaId).contextPath("/api").cookie(owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"));

        mockMvc.perform(get("/api/ideas/" + ideaId).contextPath("/api").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"));
    }

    @Test
    void approvedIdeaIsPublicInFeedAndDetail() throws Exception {
        Cookie owner = registerAndLogin("feed_public", "feed_public@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Public approved idea", VALID_DESCRIPTION, "EDUCATION");

        approve(admin, ideaId);

        mockMvc.perform(get("/api/ideas").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(ideaId));
        mockMvc.perform(get("/api/ideas/" + ideaId).contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"))
                .andExpect(jsonPath("$.description").value(VALID_DESCRIPTION));
    }

    @Test
    void searchMatchesTitleAndDescriptionCaseInsensitivelyAndEscapesWildcards() throws Exception {
        Cookie owner = registerAndLogin("feed_search", "feed_search@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        approve(admin, createIdea(owner, "Solar Garden Workshop",
                "Learn about renewable energy at the community center.", "PROJECT"));
        approve(admin, createIdea(owner, "Evening Jazz Night",
                "A live SOLAR themed music event in the park.", "EVENT"));
        approve(admin, createIdea(owner, "Repair Cafe",
                "Bring broken items and get free repair help.", "COMMUNITY"));
        approve(admin, createIdea(owner, "100% Compost Drive",
                "A literal percent sign appears in this title.", "OTHER"));
        approve(admin, createIdea(owner, "100X Compost Drive",
                "This title contains no literal percent sign.", "OTHER"));
        approve(admin, createIdea(owner, "under_score meetup",
                "An underscore appears literally in the title.", "EVENT"));
        approve(admin, createIdea(owner, "underXscore meetup",
                "This title contains no underscore at all.", "EVENT"));

        mockMvc.perform(get("/api/ideas").contextPath("/api").param("search", "solar"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2));
        mockMvc.perform(get("/api/ideas").contextPath("/api").param("search", "COMMUNITY CENTER"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));
        mockMvc.perform(get("/api/ideas").contextPath("/api").param("search", "   "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(7));
        mockMvc.perform(get("/api/ideas").contextPath("/api").param("search", "%"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].title").value("100% Compost Drive"));
        mockMvc.perform(get("/api/ideas").contextPath("/api").param("search", "_"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].title").value("under_score meetup"));
    }

    @Test
    void categoryFilterMatchesExactCategoryAndRejectsUnknownOnes() throws Exception {
        Cookie owner = registerAndLogin("feed_category", "feed_category@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        approve(admin, createIdea(owner, "Project category", VALID_DESCRIPTION, "PROJECT"));
        approve(admin, createIdea(owner, "Event category", VALID_DESCRIPTION, "EVENT"));

        mockMvc.perform(get("/api/ideas").contextPath("/api").param("category", "PROJECT"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].category").value("PROJECT"));
        mockMvc.perform(get("/api/ideas").contextPath("/api").param("category", "EVENT"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].category").value("EVENT"));
        mockMvc.perform(get("/api/ideas").contextPath("/api").param("category", "NOPE"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void recentSortOrdersByPublishedAtDescendingAndRejectsUnknownSorts() throws Exception {
        Cookie owner = registerAndLogin("feed_recent", "feed_recent@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        long older = createIdea(owner, "Older idea", VALID_DESCRIPTION, "PROJECT");
        approve(admin, older);
        Thread.sleep(25);
        long newer = createIdea(owner, "Newer idea", VALID_DESCRIPTION, "PROJECT");
        approve(admin, newer);

        mockMvc.perform(get("/api/ideas").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(newer))
                .andExpect(jsonPath("$.content[1].id").value(older));
        mockMvc.perform(get("/api/ideas").contextPath("/api").param("sort", "recent"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(newer));
        mockMvc.perform(get("/api/ideas").contextPath("/api").param("sort", "nonsense"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void featuredIdeaComesBeforeANewerRegularIdea() throws Exception {
        Cookie owner = registerAndLogin("feed_featured", "feed_featured@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        long featured = createIdea(owner, "Featured idea", VALID_DESCRIPTION, "EVENT");
        approve(admin, featured);
        pin(admin, featured);
        Thread.sleep(25);
        long newerRegular = createIdea(owner, "Newer regular idea", VALID_DESCRIPTION, "PROJECT");
        approve(admin, newerRegular);

        mockMvc.perform(get("/api/ideas").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(featured))
                .andExpect(jsonPath("$.content[0].isFeatured").value(true))
                .andExpect(jsonPath("$.content[1].id").value(newerRegular))
                .andExpect(jsonPath("$.content[1].isFeatured").value(false));
    }

    @Test
    void paginationWorksAndInvalidValuesAreRejected() throws Exception {
        Cookie owner = registerAndLogin("feed_paging", "feed_paging@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);

        approve(admin, createIdea(owner, "Page idea one", VALID_DESCRIPTION, "PROJECT"));
        approve(admin, createIdea(owner, "Page idea two", VALID_DESCRIPTION, "PROJECT"));
        approve(admin, createIdea(owner, "Page idea three", VALID_DESCRIPTION, "PROJECT"));

        mockMvc.perform(get("/api/ideas").contextPath("/api")
                        .param("page", "0").param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(2))
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.totalPages").value(2));
        mockMvc.perform(get("/api/ideas").contextPath("/api")
                        .param("page", "1").param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.page").value(1));

        mockMvc.perform(get("/api/ideas").contextPath("/api").param("size", "0"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/ideas").contextPath("/api").param("size", "51"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/ideas").contextPath("/api").param("page", "-1"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void newIdeaExposesZeroCountsAndNoVisitorVote() throws Exception {
        Cookie owner = registerAndLogin("feed_counts", "feed_counts@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Counts idea", VALID_DESCRIPTION, "PROJECT");
        approve(admin, ideaId);

        mockMvc.perform(get("/api/ideas").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].voteCount").value(0))
                .andExpect(jsonPath("$.content[0].commentCount").value(0))
                .andExpect(jsonPath("$.content[0].hasVoted").value(false));
        mockMvc.perform(get("/api/ideas/" + ideaId).contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.voteCount").value(0))
                .andExpect(jsonPath("$.commentCount").value(0))
                .andExpect(jsonPath("$.hasVoted").value(false));
    }

    @Test
    void booleanJsonFieldsUseExactIsFeaturedAndHasVotedNames() throws Exception {
        Cookie owner = registerAndLogin("feed_json", "feed_json@example.com");
        Cookie admin = login("admin", ADMIN_PASSWORD);
        long ideaId = createIdea(owner, "Json naming idea", VALID_DESCRIPTION, "PROJECT");
        approve(admin, ideaId);
        pin(admin, ideaId);

        mockMvc.perform(get("/api/ideas").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].isFeatured").value(true))
                .andExpect(jsonPath("$.content[0].hasVoted").value(false))
                .andExpect(jsonPath("$.content[0].featured").doesNotExist())
                .andExpect(jsonPath("$.content[0].voted").doesNotExist());
        mockMvc.perform(get("/api/ideas/" + ideaId).contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isFeatured").value(true))
                .andExpect(jsonPath("$.hasVoted").value(false))
                .andExpect(jsonPath("$.featured").doesNotExist())
                .andExpect(jsonPath("$.voted").doesNotExist());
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

    private long createIdea(Cookie owner, String title, String description, String category) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/ideas").contextPath("/api").cookie(owner)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "%s",
                                  "description": "%s",
                                  "category": "%s"
                                }
                                """.formatted(title, description, category)))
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

    private void pin(Cookie admin, long ideaId) throws Exception {
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/pin").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
    }

    private void archive(Cookie admin, long ideaId) throws Exception {
        mockMvc.perform(post("/api/admin/ideas/" + ideaId + "/archive").contextPath("/api").cookie(admin))
                .andExpect(status().isOk());
    }
}
