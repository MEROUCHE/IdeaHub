package com.cscc.ideahub;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.test.context.ActiveProfiles;

@ActiveProfiles("prod")
class ProdProfileIntegrationTest extends AbstractIntegrationTest {

    @Test
    void apiDocsAndSwaggerUiAreDisabled() throws Exception {
        mockMvc.perform(get("/api/v3/api-docs").contextPath("/api"))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/swagger-ui.html").contextPath("/api"))
                .andExpect(status().isNotFound());
    }

    @Test
    void healthIsUpWithoutDetails() throws Exception {
        mockMvc.perform(get("/api/actuator/health").contextPath("/api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.details").doesNotExist())
                .andExpect(jsonPath("$.components").doesNotExist());
    }
}
