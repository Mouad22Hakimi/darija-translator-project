package ma.translator.model;

/**
 * DTO for the translation response sent back to the client.
 *
 * Server returns:
 *   { "originalText": "Hello", "translatedText": "السلام", "sourceLang": "English", "targetLang": "Darija" }
 */
public class TranslationResponse {

    private String originalText;
    private String translatedText;
    private String sourceLang;
    private String targetLang = "Moroccan Arabic (Darija)";
    private long processingTimeMs;

    // No-arg constructor required by JSON-B
    public TranslationResponse() {}

    public TranslationResponse(String originalText, String translatedText,
                               String sourceLang, long processingTimeMs) {
        this.originalText = originalText;
        this.translatedText = translatedText;
        this.sourceLang = sourceLang;
        this.processingTimeMs = processingTimeMs;
    }

    public String getOriginalText()       { return originalText; }
    public void setOriginalText(String v) { this.originalText = v; }

    public String getTranslatedText()       { return translatedText; }
    public void setTranslatedText(String v) { this.translatedText = v; }

    public String getSourceLang()       { return sourceLang; }
    public void setSourceLang(String v) { this.sourceLang = v; }

    public String getTargetLang()       { return targetLang; }
    public void setTargetLang(String v) { this.targetLang = v; }

    public long getProcessingTimeMs()       { return processingTimeMs; }
    public void setProcessingTimeMs(long v) { this.processingTimeMs = v; }
}
