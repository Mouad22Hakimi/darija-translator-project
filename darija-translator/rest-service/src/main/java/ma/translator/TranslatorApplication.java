package ma.translator;

import jakarta.ws.rs.ApplicationPath;
import jakarta.ws.rs.core.Application;

/**
 * JAX-RS Application activator.
 *
 * Concept: In a Jakarta EE application, @ApplicationPath tells the runtime
 * where all REST endpoints live. Every resource class under this path is
 * automatically discovered (no XML config needed).
 *
 * The base URL becomes: http://localhost:8080/darija-translator/api/...
 */
@ApplicationPath("/api")
public class TranslatorApplication extends Application {
    // Empty body — Jakarta EE scans and registers all @Path classes automatically
}
