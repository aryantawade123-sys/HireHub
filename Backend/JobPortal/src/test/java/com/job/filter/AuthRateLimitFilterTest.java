package com.job.filter;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.job.exception.ErrorResponseWriter;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

class AuthRateLimitFilterTest {

    @org.junit.jupiter.params.ParameterizedTest
    @org.junit.jupiter.params.provider.ValueSource(strings={"/api/reviews","/api/company/verify-email","/api/company/verify-email/confirm"})
    void limitedWritesIncludeRetryTime(String path) throws Exception {
        var filter = new AuthRateLimitFilter(1,1,5,1,5,1,new ErrorResponseWriter(new ObjectMapper().registerModule(new JavaTimeModule())));
        for(int i=0;i<2;i++){
            var req=new MockHttpServletRequest("POST",path);
            req.setServletPath(path);
            var res=new MockHttpServletResponse();
            filter.doFilter(req,res,mock(FilterChain.class));
            assertEquals(i==0?200:429,res.getStatus());
            if(i==1)org.junit.jupiter.api.Assertions.assertTrue(Long.parseLong(res.getHeader("Retry-After"))>0);
        }
    }

    @Test
    void publicJobSearchReturns429WhenRateLimitExceeded() throws Exception {
        AuthRateLimitFilter filter = new AuthRateLimitFilter(
                5, 1, 5, 1, 2, 1, new ErrorResponseWriter(new ObjectMapper().registerModule(new JavaTimeModule())));
        FilterChain chain = mock(FilterChain.class);

        for (int i = 0; i < 2; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("GET", "/jobs");
            req.setServletPath("/jobs");
            req.setRemoteAddr("10.0.0.1");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, chain);
            assertEquals(200, res.getStatus());
        }

        MockHttpServletRequest blockedReq = new MockHttpServletRequest("GET", "/jobs");
        blockedReq.setServletPath("/jobs");
        blockedReq.setRemoteAddr("10.0.0.1");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        filter.doFilter(blockedReq, blockedRes, chain);

        assertEquals(429, blockedRes.getStatus());
        verify(chain, times(2)).doFilter(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any());
    }
}
