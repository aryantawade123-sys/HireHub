package com.job.service.impl;

import com.job.exception.BadRequestException;
import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Locale;

/**
 * Extracts plain text from uploaded PDF resumes using Apache PDFBox 3.x.
 */
@Slf4j
@Service
public class ResumeParserService {

    public String extractText(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Resume file cannot be empty");
        }

        String contentType = file.getContentType();
        String filename = file.getOriginalFilename();
        boolean isPdfMime = "application/pdf".equalsIgnoreCase(contentType);
        boolean isPdfExt = filename != null && filename.toLowerCase(Locale.ROOT).endsWith(".pdf");
        if (!isPdfMime && !isPdfExt) {
            throw new BadRequestException("Only PDF resumes are supported for text extraction");
        }

        try {
            byte[] bytes = file.getBytes();
            if (bytes.length == 0) {
                throw new BadRequestException("Resume file cannot be empty");
            }
            try (PDDocument document = Loader.loadPDF(bytes)) {
                PDFTextStripper stripper = new PDFTextStripper();
                String text = stripper.getText(document);
                if (text == null || text.isBlank()) {
                    log.info("PDF resume '{}' contained no extractable text (possibly scanned image)", filename);
                    return "";
                }
                return text.trim();
            }
        } catch (BadRequestException e) {
            throw e;
        } catch (IOException e) {
            log.warn("Failed to parse PDF resume '{}': {}", filename, e.getMessage());
            throw new BadRequestException("Invalid or corrupted PDF file");
        }
    }
}
