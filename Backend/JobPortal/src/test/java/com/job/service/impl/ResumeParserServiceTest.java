package com.job.service.impl;

import com.job.exception.BadRequestException;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.IOException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ResumeParserServiceTest {

    private final ResumeParserService parserService = new ResumeParserService();

    @Test
    void extractsPlainTextFromValidPdf() throws IOException {
        byte[] pdfBytes = createPdfWithText("Senior Java Developer with Spring Boot and PostgreSQL");
        MockMultipartFile file = new MockMultipartFile(
                "file", "resume.pdf", "application/pdf", pdfBytes);

        String extracted = parserService.extractText(file);

        assertTrue(extracted.contains("Senior Java Developer"));
        assertTrue(extracted.contains("PostgreSQL"));
        assertEquals(java.util.Set.of("Java","Spring Boot","PostgreSQL"),com.job.hub.SkillMatchService.detect(extracted));
    }

    @Test
    void blankOrScannedPdfReturnsEmptyStringGracefully() throws IOException {
        byte[] blankPdfBytes;
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            doc.addPage(new PDPage());
            doc.save(out);
            blankPdfBytes = out.toByteArray();
        }
        MockMultipartFile file = new MockMultipartFile(
                "file", "scanned.pdf", "application/pdf", blankPdfBytes);

        assertEquals("", parserService.extractText(file));
    }

    @Test
    void emptyCorruptedOrNonPdfThrowsBadRequest() {
        MockMultipartFile empty = new MockMultipartFile("file", "empty.pdf", "application/pdf", new byte[0]);
        MockMultipartFile nonPdf = new MockMultipartFile("file", "notes.txt", "text/plain", "hello".getBytes());
        MockMultipartFile corrupted = new MockMultipartFile("file", "bad.pdf", "application/pdf", "%PDF-corrupted".getBytes());

        assertThrows(BadRequestException.class, () -> parserService.extractText(empty));
        assertThrows(BadRequestException.class, () -> parserService.extractText(nonPdf));
        assertThrows(BadRequestException.class, () -> parserService.extractText(corrupted));
    }

    private byte[] createPdfWithText(String text) throws IOException {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            doc.addPage(page);
            try (PDPageContentStream stream = new PDPageContentStream(doc, page)) {
                stream.beginText();
                stream.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 12);
                stream.newLineAtOffset(50, 700);
                stream.showText(text);
                stream.endText();
            }
            doc.save(out);
            return out.toByteArray();
        }
    }
}
