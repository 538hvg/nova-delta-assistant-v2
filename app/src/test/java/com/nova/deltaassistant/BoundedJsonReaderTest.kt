package com.nova.deltaassistant

import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test
import java.io.ByteArrayInputStream
import java.io.InputStream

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

    @Test
    fun fallsBackToSingleByteReadWhenBulkReadMakesNoProgress() {
        val input = object : InputStream() {
            private val bytes = byteArrayOf(65, 66, 67)
            private var index = 0
            private var firstBulkRead = true

            override fun read(): Int =
                if (index >= bytes.size) -1 else bytes[index++].toInt() and 0xff

            override fun read(target: ByteArray, offset: Int, length: Int): Int {
                if (firstBulkRead) {
                    firstBulkRead = false
                    return 0
                }
                if (index >= bytes.size) return -1
                val count = minOf(length, bytes.size - index)
                bytes.copyInto(target, offset, index, index + count)
                index += count
                return count
            }
        }

        assertEquals("ABC", BoundedJsonReader.read(input, 3))
    }
}
