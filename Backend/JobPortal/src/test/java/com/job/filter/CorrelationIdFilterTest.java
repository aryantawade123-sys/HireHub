package com.job.filter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.io.IOException;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

class CorrelationIdFilterTest {

    private final CorrelationIdFilter filter = new CorrelationIdFilter();

    @AfterEach
    void cleanupMdc() {
        MDC.clear();
    }

    @Test
    void generatesUuidWhenHeaderIsMissingAndClearsMdc() throws ServletException, IOException {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/jobs");
        MockHttpServletResponse response = new MockHttpServletResponse();
        AtomicReference<String> mdcInsideChain = new AtomicReference<>();

        FilterChain chain = (req, res) -> mdcInsideChain.set(MDC.get(CorrelationIdFilter.MDC_REQUEST_ID_KEY));

        filter.doFilter(request, response, chain);

        String responseId = response.getHeader(CorrelationIdFilter.REQUEST_ID_HEADER);
        assertNotNull(responseId);
        assertNotNull(UUID.fromString(responseId));
        assertEquals(responseId, mdcInsideChain.get());
        assertNull(MDC.get(CorrelationIdFilter.MDC_REQUEST_ID_KEY));
    }

    @Test
    void preservesIncomingHeaderAndClearsMdcOnException() {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/jobs");
        request.addHeader(CorrelationIdFilter.REQUEST_ID_HEADER, "  custom-req-42  ");
        MockHttpServletResponse response = new MockHttpServletResponse();
        AtomicReference<String> mdcInsideChain = new AtomicReference<>();

        FilterChain chain = (req, res) -> {
            mdcInsideChain.set(MDC.get(CorrelationIdFilter.MDC_REQUEST_ID_KEY));
            throw new ServletException("boom");
        };

        assertThrows(ServletException.class, () -> filter.doFilter(request, response, chain));

        assertEquals("custom-req-42", mdcInsideChain.get());
        assertEquals("custom-req-42", response.getHeader(CorrelationIdFilter.REQUEST_ID_HEADER));
        assertNull(MDC.get(CorrelationIdFilter.MDC_REQUEST_ID_KEY));
    }
}
