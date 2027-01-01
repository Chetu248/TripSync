package com.tripsync.tripsync_backend.invitation.service;

import com.tripsync.tripsync_backend.invitation.entity.EmailDeliveryStatus;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
public class InvitationEmailService {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("MMM d, yyyy");

    private final RestClient restClient = RestClient.create();

    @Value("${RESEND_API_KEY:}")
    private String resendApiKey;

    @Value("${RESEND_FROM_EMAIL:onboarding@resend.dev}")
    private String fromEmail;

    @Value("${app.invitation.base-url:http://localhost:5173}")
    private String baseUrl;

    @Value("${app.invitation.expiration-hours:48}")
    private int expirationHours;

    public EmailSendResult sendInvitation(
            String inviteeEmail,
            Long tripId,
            String tripTitle,
            String destination,
            LocalDate startDate,
            LocalDate endDate,
            String inviterName,
            String rawToken
    ) {
        if (resendApiKey == null || resendApiKey.isBlank()) {
            log.warn("Invitation email skipped for trip {}: RESEND_API_KEY is not configured", tripId);
            return new EmailSendResult(
                    EmailDeliveryStatus.NOT_CONFIGURED,
                    null,
                    "Email provider is not configured (set RESEND_API_KEY on the backend)."
            );
        }

        String normalizedBase = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
        String invitationUrl = normalizedBase + "/invitations/accept?tripId=" + tripId + "&token=" + rawToken;
        String datesLine = formatDateRange(startDate, endDate);
        String safeTitle = escapeHtml(tripTitle);
        String safeDestination = destination != null && !destination.isBlank() ? escapeHtml(destination) : "To be decided";
        String safeInviter = inviterName != null && !inviterName.isBlank() ? escapeHtml(inviterName) : "A fellow traveler";
        String safeDates = datesLine != null ? escapeHtml(datesLine) : "Dates to be confirmed";
        String safeUrl = escapeHtml(invitationUrl);

        String plainText =
                safeUnescape(inviterName, "A fellow traveler") + " invited you to join the trip \"" + tripTitle + "\" on TripSync.\n\n"
                        + "Destination: " + (destination != null ? destination : "To be decided") + "\n"
                        + "Dates: " + (datesLine != null ? datesLine : "Dates to be confirmed") + "\n\n"
                        + "Accept your invitation here:\n"
                        + invitationUrl + "\n\n"
                        + "This invitation expires in " + expirationHours + " hours.\n"
                        + "If you were not expecting this invitation, you can safely ignore this email.";

        String html = """
                <!DOCTYPE html>
                <html lang="en">
                <head>
                  <meta charset="UTF-8" />
                  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                  <title>TripSync Invitation</title>
                </head>
                <body style="margin:0;padding:0;background-color:#FAF7F0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;">
                  <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="background-color:#FAF7F0;padding:32px 16px;">
                    <tr>
                      <td align="center">
                        <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
                          <tr>
                            <td style="background-color:#0F766E;padding:24px 32px;">
                              <div style="font-size:20px;font-weight:800;color:#FFFFFF;letter-spacing:-0.02em;">TripSync</div>
                              <div style="font-size:12px;color:#CCFBF1;margin-top:2px;">Group travel planning &amp; shared expenses</div>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:32px;">
                              <h1 style="margin:0 0 12px 0;font-size:22px;font-weight:800;color:#0F172A;">You're invited to join a trip</h1>
                              <p style="margin:0 0 24px 0;font-size:14px;line-height:1.6;color:#475569;">
                                <strong style="color:#0F172A;">%s</strong> invited you to collaborate on the trip below.
                              </p>
                              <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="background-color:#FAF7F0;border:1px solid #E2E8F0;border-radius:12px;margin-bottom:24px;">
                                <tr>
                                  <td style="padding:18px 20px;">
                                    <div style="font-size:17px;font-weight:700;color:#0F172A;margin-bottom:8px;">%s</div>
                                    <div style="font-size:13px;color:#475569;margin-bottom:4px;"><strong>Destination:</strong> %s</div>
                                    <div style="font-size:13px;color:#475569;"><strong>Dates:</strong> %s</div>
                                  </td>
                                </tr>
                              </table>
                              <table role="presentation" cellspacing="0" cellpadding="0" style="margin-bottom:24px;">
                                <tr>
                                  <td style="border-radius:10px;background-color:#0F766E;">
                                    <a href="%s" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 24px;font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:10px;">Accept invitation</a>
                                  </td>
                                </tr>
                              </table>
                              <p style="margin:0 0 12px 0;font-size:12px;line-height:1.6;color:#64748B;">
                                This link expires in <strong>%d hours</strong>. If the button doesn't work, copy and paste this URL into your browser:
                              </p>
                              <p style="margin:0;font-size:12px;line-height:1.5;word-break:break-all;color:#0F766E;">%s</p>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:18px 32px;background-color:#F8FAFC;border-top:1px solid #E2E8F0;font-size:11px;color:#94A3B8;">
                              If you weren't expecting this invitation, you can safely ignore this email.
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(safeInviter, safeTitle, safeDestination, safeDates, safeUrl, expirationHours, safeUrl);

        Map<String, Object> requestBody = Map.of(
                "from", fromEmail,
                "to", List.of(inviteeEmail),
                "subject", inviterName + " invited you to " + tripTitle + " on TripSync",
                "text", plainText,
                "html", html
        );

        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> response = restClient.post()
                    .uri("https://api.resend.com/emails")
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("Authorization", "Bearer " + resendApiKey.trim())
                    .body(requestBody)
                    .retrieve()
                    .body(Map.class);
            String messageId = response != null && response.get("id") != null
                    ? String.valueOf(response.get("id"))
                    : null;
            return new EmailSendResult(EmailDeliveryStatus.SENT, messageId, null);
        } catch (RestClientResponseException ex) {
            String errSummary = "Email provider returned HTTP " + ex.getStatusCode().value();
            log.error("Failed to send invitation email for trip {}: {}", tripId, errSummary);
            return new EmailSendResult(EmailDeliveryStatus.FAILED, null, errSummary);
        } catch (Exception ex) {
            log.error("Failed to send invitation email for trip {}: {}", tripId, ex.getClass().getSimpleName());
            return new EmailSendResult(EmailDeliveryStatus.FAILED, null, "Email delivery failed. Please retry.");
        }
    }

    private String formatDateRange(LocalDate start, LocalDate end) {
        if (start == null && end == null) return null;
        if (start != null && end != null) {
            return start.format(DATE_FMT) + " – " + end.format(DATE_FMT);
        }
        return start != null ? start.format(DATE_FMT) : end.format(DATE_FMT);
    }

    private String safeUnescape(String val, String fallback) {
        return val != null && !val.isBlank() ? val : fallback;
    }

    private String escapeHtml(String value) {
        if (value == null) return "";
        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }

    public record EmailSendResult(
            EmailDeliveryStatus status,
            String providerMessageId,
            String errorMessage
    ) {
    }
}
