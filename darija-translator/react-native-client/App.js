/**
 * React Native Mobile Client — Darija Translator
 *
 * CONCEPTS:
 * ─────────────────────────────────────────────────────────────
 * React Native: A framework that lets you write mobile apps using
 * React (JavaScript/TypeScript). The same JavaScript code runs on
 * iOS and Android via a native bridge.
 *
 * fetch() in React Native: The same Fetch API as in browsers.
 * We use it to call our Jakarta REST service.
 *
 * AsyncStorage: React Native's persistent key-value storage
 * (equivalent to localStorage in browsers).
 *
 * Basic Auth: We manually create the Authorization header using
 * btoa() (or Buffer in Node.js environments).
 * ─────────────────────────────────────────────────────────────
 *
 * Setup:
 *   npx create-expo-app DarijaTranslator
 *   cd DarijaTranslator
 *   Replace App.js with this file
 *   npx expo start
 *
 * For physical device: change SERVER_URL to your machine's IP
 *   e.g., http://192.168.1.100:8080/darija-translator/api/translate
 */

import React, { useState, useCallback } from 'react';
import {
    SafeAreaView,
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    ScrollView,
    Platform,
    Alert,
    Clipboard,
} from 'react-native';

// ─── Configuration ────────────────────────────────────────────────────────────
// Change this to your machine's local IP when using a physical device
const SERVER_URL = 'http://10.0.2.2:8080/darija-translator/api/translate';
// (10.0.2.2 is Android emulator's alias for your host machine's localhost)

const USERNAME = 'translator';
const PASSWORD = 'pass123';
// ─────────────────────────────────────────────────────────────────────────────

const LANGUAGES = ['English', 'French', 'Spanish', 'Arabic'];

export default function App() {
    const [inputText, setInputText]     = useState('');
    const [sourceLang, setSourceLang]   = useState('English');
    const [translation, setTranslation] = useState('');
    const [isLoading, setIsLoading]     = useState(false);
    const [error, setError]             = useState('');
    const [processingTime, setProcessingTime] = useState(null);

    const handleTranslate = useCallback(async () => {
        if (!inputText.trim()) {
            Alert.alert('Empty Input', 'Please enter text to translate.');
            return;
        }

        setIsLoading(true);
        setError('');
        setTranslation('');

        // Build Basic Auth header
        // React Native doesn't have btoa(), but it's available in Expo
        const credentials = btoa(`${USERNAME}:${PASSWORD}`);

        try {
            const response = await fetch(SERVER_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'Authorization': `Basic ${credentials}`,
                },
                body: JSON.stringify({
                    text: inputText,
                    sourceLang: sourceLang,
                }),
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`Server error ${response.status}: ${errText}`);
            }

            const data = await response.json();
            setTranslation(data.translatedText);
            setProcessingTime(data.processingTimeMs);

        } catch (err) {
            let msg = err.message;
            if (msg.includes('Network request failed')) {
                msg = 'Cannot connect to server. Make sure your REST service is running and the IP address is correct.';
            }
            setError(msg);
        } finally {
            setIsLoading(false);
        }
    }, [inputText, sourceLang]);

    const copyToClipboard = () => {
        Clipboard.setString(translation);
        Alert.alert('Copied!', 'Translation copied to clipboard.');
    };

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scroll}>

                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.flag}>🇲🇦</Text>
                    <Text style={styles.title}>Darija Translator</Text>
                </View>

                {/* Language selector */}
                <Text style={styles.label}>Source Language</Text>
                <View style={styles.langRow}>
                    {LANGUAGES.map((lang) => (
                        <TouchableOpacity
                            key={lang}
                            style={[styles.langChip, sourceLang === lang && styles.langChipActive]}
                            onPress={() => setSourceLang(lang)}
                        >
                            <Text style={[styles.langChipText, sourceLang === lang && styles.langChipTextActive]}>
                                {lang}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Input */}
                <Text style={styles.label}>Text to Translate</Text>
                <TextInput
                    style={styles.input}
                    multiline
                    numberOfLines={4}
                    placeholder="Type or paste text here..."
                    placeholderTextColor="#a0aec0"
                    value={inputText}
                    onChangeText={setInputText}
                />

                {/* Button */}
                <TouchableOpacity
                    style={[styles.button, isLoading && styles.buttonDisabled]}
                    onPress={handleTranslate}
                    disabled={isLoading}
                >
                    {isLoading ? (
                        <ActivityIndicator color="white" />
                    ) : (
                        <Text style={styles.buttonText}>Translate to Darija</Text>
                    )}
                </TouchableOpacity>

                {/* Error */}
                {!!error && (
                    <View style={styles.errorBox}>
                        <Text style={styles.errorText}>⚠ {error}</Text>
                    </View>
                )}

                {/* Result */}
                {!!translation && (
                    <View style={styles.resultBox}>
                        <Text style={styles.resultLabel}>Darija Translation</Text>
                        <Text style={styles.resultText}>{translation}</Text>
                        {processingTime && (
                            <Text style={styles.metaText}>
                                Translated in {processingTime}ms
                            </Text>
                        )}
                        <TouchableOpacity style={styles.copyBtn} onPress={copyToClipboard}>
                            <Text style={styles.copyBtnText}>Copy Translation</Text>
                        </TouchableOpacity>
                    </View>
                )}

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f7fafc' },
    scroll: { padding: 20 },
    header: { flexDirection: 'row', alignItems: 'center', marginBottom: 28 },
    flag: { fontSize: 32, marginRight: 12 },
    title: { fontSize: 24, fontWeight: '700', color: '#2b6cb0' },
    label: { fontSize: 12, fontWeight: '600', color: '#718096', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
    langRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
    langChip: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 20, backgroundColor: '#e2e8f0' },
    langChipActive: { backgroundColor: '#2b6cb0' },
    langChipText: { fontSize: 14, color: '#4a5568' },
    langChipTextActive: { color: 'white', fontWeight: '600' },
    input: {
        backgroundColor: 'white',
        borderRadius: 10,
        borderWidth: 1.5,
        borderColor: '#cbd5e0',
        padding: 14,
        fontSize: 15,
        minHeight: 110,
        textAlignVertical: 'top',
        marginBottom: 14,
        color: '#2d3748',
    },
    button: {
        backgroundColor: '#2b6cb0',
        borderRadius: 10,
        padding: 14,
        alignItems: 'center',
        marginBottom: 16,
    },
    buttonDisabled: { backgroundColor: '#a0aec0' },
    buttonText: { color: 'white', fontSize: 16, fontWeight: '700' },
    errorBox: { backgroundColor: '#fff5f5', borderRadius: 10, borderWidth: 1.5, borderColor: '#fed7d7', padding: 14, marginBottom: 14 },
    errorText: { color: '#c53030', fontSize: 14 },
    resultBox: { backgroundColor: 'white', borderRadius: 10, borderWidth: 2, borderColor: '#bee3f8', padding: 18 },
    resultLabel: { fontSize: 12, fontWeight: '600', color: '#4299e1', marginBottom: 8 },
    resultText: { fontSize: 20, lineHeight: 30, color: '#2d3748', writingDirection: 'auto' },
    metaText: { fontSize: 12, color: '#a0aec0', marginTop: 10 },
    copyBtn: { marginTop: 12, padding: 10, backgroundColor: '#ebf8ff', borderRadius: 8, alignItems: 'center' },
    copyBtnText: { color: '#2b6cb0', fontWeight: '600', fontSize: 14 },
});
