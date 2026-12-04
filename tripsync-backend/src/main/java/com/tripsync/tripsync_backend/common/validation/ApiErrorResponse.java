package com.tripsync.tripsync_backend.common.validation;

import java.time.LocalDateTime;
import java.util.Map;

public record ApiErrorResponse(
        LocalDateTime timestamp ,
        int status ,
        String error ,
        String message ,
        String path ,
        Map<String , String> validationErrors) {
}
