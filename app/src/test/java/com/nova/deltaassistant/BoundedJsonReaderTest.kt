package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test
import java.io.ByteArrayInputStream

class BoundedJsonReaderTest {
    @Test
    fun acceptsInputAtExactByteLimit() {
        val raw = "地图"
        val bytes = raw.toByteArray(Charsets.UTF_8)
        assertEquals(raw, BoundedJsonReader.read(ByteArrayInputStream(bytes), bytes.size))
    }

    @Test
    fun rejectsInputOneByteOverLimit() {
        val input = ByteArrayInputStream(byteArrayOf(1, 2, 3, 4))
        assertThrows(IllegalArgumentException::class.java) {
            BoundedJsonReader.read(input, 3)
        }
    }

    @Test
    fun rejectsNonPositiveLimit() {
        assertThrows(IllegalArgumentException::class.java) {
            BoundedJsonReader.read(ByteArrayInputStream(byteArrayOf(1)), 0)
        }
    }

    @Test
    fun acceptsEmptyInput() {
        assertEquals("", BoundedJsonReader.read(ByteArrayInputStream(byteArrayOf()), 1))
    }
}
