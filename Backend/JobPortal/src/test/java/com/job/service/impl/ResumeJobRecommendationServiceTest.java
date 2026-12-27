package com.job.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.job.dto.response.PageResponseDTO;
import com.job.exception.BadRequestException;
import com.job.service.interfaces.IJobService;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class ResumeJobRecommendationServiceTest {

    private final IJobService jobService = mock(IJobService.class);
    private final ResumeJobRecommendationService service =
            new ResumeJobRecommendationService(jobService, new ObjectMapper(), "", "test-model");

    @Test
    void validResumeWithNoActiveJobsReturnsAnEmptyShortlist() {
        when(jobService.searchJobs(null, null, null, null, true, 0, 50))
                .thenReturn(new PageResponseDTO<>(List.of(), 0, 0, 0, 50, true));

        var result = service.recommendJobs(validPdf());

        assertEquals(0, result.jobsAnalyzed());
        assertEquals(0, result.recommendations().size());
        verify(jobService).searchJobs(null, null, null, null, true, 0, 50);
    }

    @Test
    void invalidPdfIsRejectedBeforeSearchingJobs() {
        MockMultipartFile invalidPdf = new MockMultipartFile(
                "resume", "resume.pdf", "application/pdf", "not a PDF".getBytes());

        assertThrows(BadRequestException.class, () -> service.recommendJobs(invalidPdf));
        verifyNoInteractions(jobService);
    }

    @Test
    void missingProviderRanksAcrossPagesAndReportsGaps() throws Exception {
        var a = new com.job.dto.response.JobResponseDTO();
        a.setRequiredSkills(List.of("Java", "Docker"));
        var b = new com.job.dto.response.JobResponseDTO();
        b.setRequiredSkills(List.of("Spring Boot"));
        when(jobService.searchJobs(null, null, null, null, true, 0, 50))
                .thenReturn(new PageResponseDTO<>(List.of(a),0,2,2,50,false));
        when(jobService.searchJobs(null, null, null, null, true, 1, 50))
                .thenReturn(new PageResponseDTO<>(List.of(b),1,2,2,50,true));
        var result = service.recommendJobs(pdf("Java Spring Boot"));
        assertEquals(2, result.jobsAnalyzed());
        assertEquals(b, result.recommendations().get(0).job());
        assertEquals(100, result.recommendations().get(0).matchScore());
        assertEquals(List.of("Docker"), result.recommendations().get(1).skillGaps());
        assertEquals(0, service.recommendJobs(pdf("Photography")).recommendations().size());
        var blank = pdf(" ");
        assertThrows(BadRequestException.class, () -> service.recommendJobs(blank));
    }

    private MockMultipartFile pdf(String text) throws Exception {
        try (var doc = new org.apache.pdfbox.pdmodel.PDDocument()) {
            var page = new org.apache.pdfbox.pdmodel.PDPage();
            doc.addPage(page);
            try (var stream = new org.apache.pdfbox.pdmodel.PDPageContentStream(doc, page)) {
                stream.beginText();
                stream.setFont(new org.apache.pdfbox.pdmodel.font.PDType1Font(
                        org.apache.pdfbox.pdmodel.font.Standard14Fonts.FontName.HELVETICA), 12);
                stream.newLineAtOffset(50, 500);
                stream.showText(text);
                stream.endText();
            }
            var out = new java.io.ByteArrayOutputStream();
            doc.save(out);
            return new MockMultipartFile("resume","test.pdf","application/pdf",out.toByteArray());
        }
    }

    private MockMultipartFile validPdf() {
        return new MockMultipartFile(
                "resume", "resume.pdf", "application/pdf", new byte[]{'%', 'P', 'D', 'F', '-'});
    }
}
