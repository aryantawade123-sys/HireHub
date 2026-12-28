package com.job.hub;

import com.job.entity.*;
import com.job.dto.response.NotificationDTO;
import com.job.designpatterns.Observer.JobSeekerNotificationObserver;
import com.job.service.impl.MockInterviewService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class NotificationStreamsTest {
    @Test void onlyRecipientsTabsReceiveTheEvent() throws Exception {
        var streams = new NotificationStreams();
        var mvc = MockMvcBuilders.standaloneSetup(streams).build();
        var a = new JobSeeker(); a.setId(1L);
        var b = new Employer(); b.setId(2L);
        var first = mvc.perform(get("/api/notifications/stream").requestAttr("user",a)).andReturn();
        var other = mvc.perform(get("/api/notifications/stream").requestAttr("user",b)).andReturn();
        var tab = mvc.perform(get("/api/notifications/stream").requestAttr("user",a)).andReturn();
        var dto = new NotificationDTO(); dto.setId(12L); dto.setMessage("Interview scheduled");
        streams.publish(1L,dto);
        for (var result : java.util.List.of(first,tab)) {
            assertTrue(result.getResponse().getContentAsString().contains("Interview scheduled"));
            assertTrue(result.getResponse().getContentAsString().contains("id:12"));
        }
        assertFalse(other.getResponse().getContentAsString().contains("Interview scheduled"));
    }

    @Test void newApplicationGoesToJobOwner() {
        var publisher = mock(ApplicationEventPublisher.class);
        var owner = new Employer(); owner.setId(10L);
        var job = new Job(); job.setEmployer(owner); job.setTitle("Developer");
        var app = new Application(); app.setId(25L); app.setJob(job);
        new JobSeekerNotificationObserver(publisher).applied(app);
        verify(publisher).publishEvent(new Alert(10L, "New application for Developer",25L));
    }

    @Test void availabilityDoesNotRequireProviderCalls() {
        assertFalse(new MockInterviewService(new ObjectMapper()," ","model").configured());
        assertTrue(new MockInterviewService(new ObjectMapper(),"example","model").configured());
    }
}
