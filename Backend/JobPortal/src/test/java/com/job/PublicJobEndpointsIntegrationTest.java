package com.job;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.job.filter.CorrelationIdFilter;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ActiveProfiles("test")
@SpringBootTest
@AutoConfigureMockMvc
class PublicJobEndpointsIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void anonymousGuestsCanListAndViewSingleJob() throws Exception {
        MvcResult listResult = mockMvc.perform(get("/jobs?page=0&size=5"))
                .andExpect(status().isOk())
                .andExpect(header().exists(CorrelationIdFilter.REQUEST_ID_HEADER))
                .andExpect(jsonPath("$.content").isArray())
                .andReturn();

        JsonNode json = objectMapper.readTree(listResult.getResponse().getContentAsString());
        JsonNode content = json.get("content");
        if (content != null && content.size() > 0) {
            long firstJobId = content.get(0).get("id").asLong();
            mockMvc.perform(get("/jobs/" + firstJobId))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.id").value(firstJobId));
        }
    }
}
