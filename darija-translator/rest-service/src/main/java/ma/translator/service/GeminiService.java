package ma.translator.service;

import com.google.gson.Gson;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import okhttp3.*;

import jakarta.enterprise.context.ApplicationScoped;
import java.io.IOException;
import java.util.concurrent.TimeUnit;
import java.util.logging.Logger;

/**
 * Service layer that communicates with Google Gemini Flash API.
 *
 * CONCEPTS EXPLAINED:
 * ─────────────────────────────────────────────────────────────
 * 1. @ApplicationScoped (CDI - Contexts and Dependency Injection):
 *    This bean is created ONCE for the whole application lifetime,
 *    similar to a Singleton. The container manages its lifecycle.
 *
 * 2. Service Layer Pattern:
 *    Separating "business logic" (calling the LLM) from the REST
 *    resource class (handling HTTP). This is the Service-Oriented
 *    principle: each component has ONE responsibility.
 *
 * 3. OkHttp:
 *    A lightweight Java HTTP client used to make outbound HTTP
 *    calls to the Gemini REST API. We are CONSUMING a 3rd-party
 *    REST service, making us a REST client too.
 *
 * HOW TO GET YOUR GEMINI API KEY:
 *   1. Go to https://aistudio.google.com/app/apikey
 *   2. Create a free API key
 *   3. Paste it below or set the env var GEMINI_API_KEY
 */
@ApplicationScoped
public class GeminiService {

    private static final Logger LOG = Logger.getLogger(GeminiService.class.getName());

    // ─── CONFIGURE THIS ────────────────────────────────────────────────────────
    // Option A: hardcode your key here (for development only, never commit)
    private static final String GEMINI_API_KEY = System.getenv()
            .getOrDefault("GEMINI_API_KEY", "YOUR_GEMINI_API_KEY_HERE");

    // Option B: use environment variable  →  export GEMINI_API_KEY=AIza...
    // ───────────────────────────────────────────────────────────────────────────

    private static final String GEMINI_URL =
        "https://generativelanguage.googleapis.com/v1beta/models/" +
        "gemini-1.5-flash:generateContent?key=" + GEMINI_API_KEY;

    private final OkHttpClient httpClient = new OkHttpClient.Builder()
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .build();

    private final Gson gson = new Gson();

    /**
     * Translates text from sourceLang to Moroccan Arabic Darija using Gemini.
     *
     * @param text       The text to translate
     * @param sourceLang The source language (e.g., "English")
     * @return The translated Darija text
     */
    public String translate(String text, String sourceLang) throws IOException {

        // Build the prompt for Gemini
        // A well-crafted prompt = better output (prompt engineering)
        String prompt = String.format(
            "You are an expert translator specializing in Moroccan Arabic Dialect (Darija). " +
            "Translate the following %s text to Moroccan Arabic Darija. " +
            "Return ONLY the translation, no explanations. " +
            "Use Latin script (Franco-Arab) if the text is informal, or Arabic script if formal.\n\n" +
            "Text to translate: %s",
            sourceLang, text
        );

        // Build the JSON request body for Gemini API
        // Structure required: { "contents": [{ "parts": [{ "text": "..." }] }] }
        JsonObject part = new JsonObject();
        part.addProperty("text", prompt);

        JsonArray parts = new JsonArray();
        parts.add(part);

        JsonObject content = new JsonObject();
        content.add("parts", parts);

        JsonArray contents = new JsonArray();
        contents.add(content);

        JsonObject requestBody = new JsonObject();
        requestBody.add("contents", contents);

        // Add generation config for better results
        JsonObject generationConfig = new JsonObject();
        generationConfig.addProperty("temperature", 0.3);  // lower = more deterministic
        generationConfig.addProperty("maxOutputTokens", 512);
        requestBody.add("generationConfig", generationConfig);

        // Make the HTTP POST request to Gemini
        RequestBody body = RequestBody.create(
            gson.toJson(requestBody),
            MediaType.parse("application/json")
        );

        Request request = new Request.Builder()
            .url(GEMINI_URL)
            .post(body)
            .build();

        LOG.info("Calling Gemini API for translation...");

        try (Response response = httpClient.newCall(request).execute()) {
            if (!response.isSuccessful()) {
                String errorBody = response.body() != null ? response.body().string() : "No body";
                throw new IOException("Gemini API error " + response.code() + ": " + errorBody);
            }

            String responseJson = response.body().string();
            return extractTranslation(responseJson);
        }
    }

    /**
     * Parses the Gemini API response and extracts the translated text.
     *
     * Gemini response structure:
     * {
     *   "candidates": [{
     *     "content": {
     *       "parts": [{ "text": "<translation here>" }]
     *     }
     *   }]
     * }
     */
    private String extractTranslation(String responseJson) {
        JsonObject response = gson.fromJson(responseJson, JsonObject.class);
        return response
            .getAsJsonArray("candidates")
            .get(0).getAsJsonObject()
            .getAsJsonObject("content")
            .getAsJsonArray("parts")
            .get(0).getAsJsonObject()
            .get("text").getAsString()
            .trim();
    }
}
