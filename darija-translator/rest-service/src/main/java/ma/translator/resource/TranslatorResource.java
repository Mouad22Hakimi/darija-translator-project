package ma.translator.resource;

import ma.translator.model.TranslationRequest;
import ma.translator.model.TranslationResponse;
import ma.translator.service.GeminiService;

import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.*;

import java.io.IOException;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * TranslatorResource — the main RESTful web service endpoint.
 *
 * ═══════════════════════════════════════════════════════════════════
 * CORE CONCEPTS (Service-Oriented Model):
 * ═══════════════════════════════════════════════════════════════════
 *
 * 1. REST (Representational State Transfer):
 *    An architectural style where resources are identified by URLs,
 *    and actions are performed using HTTP methods (GET, POST, PUT, DELETE).
 *    This class IS the resource — it represents "translation operations".
 *
 * 2. @Path("/translate"):
 *    Maps this class to the URL segment /api/translate
 *    Full URL: http://localhost:8080/darija-translator/api/translate
 *
 * 3. @POST:
 *    Translation is a POST because we're SENDING data (text to translate)
 *    and it's not idempotent (multiple calls could differ due to LLM variability).
 *
 * 4. @Consumes / @Produces:
 *    Declares the contract of the endpoint — what formats it accepts and returns.
 *    This is the "interface" of the web service (like a WSDL in SOAP).
 *
 * 5. @Inject:
 *    CDI Dependency Injection — the container provides GeminiService.
 *    We never call `new GeminiService()` — inversion of control.
 *
 * 6. @RolesAllowed:
 *    Jakarta Security — only authenticated users with the "translator" role
 *    can call this endpoint. Part of Basic Authentication setup.
 *
 * 7. CORS:
 *    Cross-Origin Resource Sharing headers allow browser clients (Chrome
 *    extension, PHP page) to call this endpoint from a different origin.
 * ═══════════════════════════════════════════════════════════════════
 */
@Path("/translate")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class TranslatorResource {

    private static final Logger LOG = Logger.getLogger(TranslatorResource.class.getName());

    @Inject
    private GeminiService geminiService;

    /**
     * POST /api/translate
     * Translates text to Moroccan Arabic Darija.
     *
     * Example request body:
     *   { "text": "Good morning", "sourceLang": "English" }
     *
     * Example response:
     *   { "originalText": "Good morning", "translatedText": "Sbah lkhir", ... }
     */
    @POST
    @RolesAllowed("translator")   // Remove this line if you skip auth for testing
    public Response translate(@Valid TranslationRequest request) {

        if (request == null || request.getText() == null || request.getText().isBlank()) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity("{\"error\": \"Text field is required\"}")
                    .build();
        }

        LOG.info("Translation request: \"" + request.getText() + "\" from " + request.getSourceLang());

        long startTime = System.currentTimeMillis();

        try {
            String translated = geminiService.translate(request.getText(), request.getSourceLang());
            long duration = System.currentTimeMillis() - startTime;

            TranslationResponse responseObj = new TranslationResponse(
                request.getText(),
                translated,
                request.getSourceLang(),
                duration
            );

            return Response.ok(responseObj)
                    .header("Access-Control-Allow-Origin", "*")        // CORS
                    .header("Access-Control-Allow-Headers", "Authorization, Content-Type")
                    .build();

        } catch (IOException e) {
            LOG.log(Level.SEVERE, "LLM call failed", e);
            return Response.status(Response.Status.SERVICE_UNAVAILABLE)
                    .entity("{\"error\": \"Translation service unavailable: " + e.getMessage() + "\"}")
                    .build();
        }
    }

    /**
     * GET /api/translate/health
     * Health check endpoint — no authentication required.
     * Useful for Postman / monitoring tools.
     */
    @GET
    @Path("/health")
    @PermitAll   // No authentication required for health check
    public Response healthCheck() {
        return Response.ok("{\"status\": \"UP\", \"service\": \"Darija Translator\"}")
                .header("Access-Control-Allow-Origin", "*")
                .build();
    }

    /**
     * OPTIONS /api/translate
     * CORS preflight — browsers send this before cross-origin POST requests.
     */
    @OPTIONS
    @PermitAll
    public Response corsPreFlight() {
        return Response.ok()
                .header("Access-Control-Allow-Origin", "*")
                .header("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
                .header("Access-Control-Allow-Headers", "Authorization, Content-Type")
                .build();
    }
}
