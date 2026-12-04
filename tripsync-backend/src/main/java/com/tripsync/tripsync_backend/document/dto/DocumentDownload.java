package com.tripsync.tripsync_backend.document.dto;

import org.springframework.core.io.Resource;

public record DocumentDownload(
        Resource resource,
        String originalFilename,
        String contentType) {
}
