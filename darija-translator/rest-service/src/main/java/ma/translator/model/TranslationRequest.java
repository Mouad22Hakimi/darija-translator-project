package ma.translator.model;

/**
 * DTO (Data Transfer Object) for incoming translation requests.
 *
 * Concept: DTOs are plain Java objects used to carry data between
 * the client and the REST endpoint. Jakarta JSON-B (or Jackson)
 * automatically serialises/deserialises them to/from JSON.
 *
 * Client sends:
 *   POST /api/translate
 *   { "text": "Hello", "sourceLang": "English" }
 */
public class TranslationRequest {

    private String text;
    private String sourceLang = "English"; // default source language

    // No-arg constructor required by JSON-B
    public TranslationRequest() {}

    public TranslationRequest(String text, String sourceLang) {
        this.text = text;
        this.sourceLang = sourceLang;
    }

    public String getText() { return text; }
    public void setText(String text) { this.text = text; }

    public String getSourceLang() { return sourceLang; }
    public void setSourceLang(String sourceLang) { this.sourceLang = sourceLang; }
}
