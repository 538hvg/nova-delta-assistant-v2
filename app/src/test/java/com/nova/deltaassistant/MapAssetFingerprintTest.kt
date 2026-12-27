package com.nova.deltaassistant

import java.io.ByteArrayInputStream
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class MapAssetFingerprintTest {

    @Test
    fun calculatesKnownSha256ForAsciiBytes() {
        val actual = calculateMapAssetSha256(ByteArrayInputStream("abc".toByteArray()))
        assertEquals(
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
            actual
        )
    }

    @Test
    fun calculatesKnownSha256ForEmptyAsset() {
        val actual = calculateMapAssetSha256(ByteArrayInputStream(byteArrayOf()))
        assertEquals(
            "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
            actual
        )
    }

    @Test
    fun acceptsOnlySafeMapsAssetPaths() {
        assertTrue(isSafeCanonicalMapAssetPath("maps/zero_dam.jpg"))
        assertTrue(isSafeCanonicalMapAssetPath("maps/base/space_city.jpg"))
        assertFalse(isSafeCanonicalMapAssetPath("../maps/zero_dam.jpg"))
        assertFalse(isSafeCanonicalMapAssetPath("maps/../zero_dam.jpg"))
        assertFalse(isSafeCanonicalMapAssetPath("assets/zero_dam.jpg"))
        assertFalse(isSafeCanonicalMapAssetPath("maps\\zero_dam.jpg"))
        assertFalse(isSafeCanonicalMapAssetPath("maps/"))
    }
}
