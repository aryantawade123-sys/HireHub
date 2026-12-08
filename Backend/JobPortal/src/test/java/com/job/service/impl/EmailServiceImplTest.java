package com.job.service.impl;

import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Properties;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EmailServiceImplTest {

    @Mock
    private JavaMailSender mailSender;

    private EmailServiceImpl emailService;

    @BeforeEach
    void setUp() {
        emailService = new EmailServiceImpl(mailSender);
        ReflectionTestUtils.setField(emailService, "fromEmail", "noreply@hirehub.dev");
        ReflectionTestUtils.setField(emailService, "fromName", "HireHub");
    }

    @Test
    void sendApplicationStatusUpdateSupportsAllPipelineStages() {
        when(mailSender.createMimeMessage()).thenAnswer(inv -> new MimeMessage(Session.getInstance(new Properties())));

        for (String stage : new String[]{"PENDING", "REVIEWED", "INTERVIEW", "OFFERED", "REJECTED"}) {
            assertDoesNotThrow(() ->
                    emailService.sendApplicationStatusUpdate("candidate@example.com", "Alex", "Java Developer", stage));
        }

        verify(mailSender, times(5)).send(any(MimeMessage.class));
    }

    @Test
    void sendFailureIsCaughtAndDoesNotPropagate() {
        when(mailSender.createMimeMessage()).thenReturn(new MimeMessage(Session.getInstance(new Properties())));
        doThrow(new MailSendException("SMTP unavailable")).when(mailSender).send(any(MimeMessage.class));

        assertDoesNotThrow(() ->
                emailService.sendApplicationStatusUpdate("candidate@example.com", "Alex", "Java Developer", "OFFERED"));
    }
}
