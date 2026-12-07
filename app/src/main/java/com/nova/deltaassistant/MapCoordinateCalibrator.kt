package com.nova.deltaassistant

/**
 * Converts normalized minimap coordinates into normalized canonical-map coordinates.
 *
 * Calibration requires at least three non-collinear landmark correspondences.
 * The transform is affine (translation, rotation, scale and shear); it does not
 * discover landmarks itself. Callers must supply correspondences from verified
 * visual anchors on the current map variant.
 */
data class CalibrationAnchor(
    val sourceX: Double,
    val sourceY: Double,
    val mapX: Double,
    val mapY: Double
)

data class MapCoordinate(
    val x: Double,
    val y: Double
)

data class MapCoordinateTransform internal constructor(
    private val xCoefficients: DoubleArray,
    private val yCoefficients: DoubleArray,
    val rmsError: Double,
    val anchorCount: Int
) {
    fun map(sourceX: Double, sourceY: Double): MapCoordinate? {
        if (!sourceX.isFinite() || !sourceY.isFinite()) return null
        if (sourceX !in 0.0..1.0 || sourceY !in 0.0..1.0) return null
        val x = xCoefficients[0] + xCoefficients[1] * sourceX + xCoefficients[2] * sourceY
        val y = yCoefficients[0] + yCoefficients[1] * sourceX + yCoefficients[2] * sourceY
        if (!x.isFinite() || !y.isFinite() || x !in 0.0..1.0 || y !in 0.0..1.0) return null
        return MapCoordinate(x, y)
    }
}

object MapCoordinateCalibrator {
    /**
     * Fits an affine transform with least squares and rejects poorly aligned anchors.
     * RMS error is measured in normalized canonical-map units.
     */
    fun fit(
        anchors: List<CalibrationAnchor>,
        maxRmsError: Double = 0.015,
        maxAnchorError: Double = maxRmsError * 2.5
    ): MapCoordinateTransform? {
        if (anchors.size < 3 || !maxRmsError.isFinite() || maxRmsError <= 0.0 ||
            !maxAnchorError.isFinite() || maxAnchorError <= 0.0) return null
        if (anchors.any {
                !it.sourceX.isFinite() || !it.sourceY.isFinite() ||
                    !it.mapX.isFinite() || !it.mapY.isFinite() ||
                    it.sourceX !in 0.0..1.0 || it.sourceY !in 0.0..1.0 ||
                    it.mapX !in 0.0..1.0 || it.mapY !in 0.0..1.0
            }) return null

        val normal = Array(3) { DoubleArray(3) }
        val rhsX = DoubleArray(3)
        val rhsY = DoubleArray(3)
        anchors.forEach { anchor ->
            val row = doubleArrayOf(1.0, anchor.sourceX, anchor.sourceY)
            for (r in 0..2) {
                rhsX[r] += row[r] * anchor.mapX
                rhsY[r] += row[r] * anchor.mapY
                for (c in 0..2) normal[r][c] += row[r] * row[c]
            }
        }

        // Reject numerically fragile anchor layouts (for example, landmarks
        // almost on one line). A mathematically solvable affine fit is not
        // necessarily stable enough to drive an on-screen navigation arrow.
        val gramDeterminant =
            normal[0][0] * (normal[1][1] * normal[2][2] - normal[1][2] * normal[2][1]) -
            normal[0][1] * (normal[1][0] * normal[2][2] - normal[1][2] * normal[2][0]) +
            normal[0][2] * (normal[1][0] * normal[2][1] - normal[1][1] * normal[2][0])
        if (!gramDeterminant.isFinite() || gramDeterminant < 1e-8) return null

        val xCoefficients = solve(normal, rhsX) ?: return null
        val yCoefficients = solve(normal, rhsY) ?: return null
        val determinant = xCoefficients[1] * yCoefficients[2] -
            xCoefficients[2] * yCoefficients[1]
        if (!determinant.isFinite() || kotlin.math.abs(determinant) < 1e-6) return null

        val residuals = anchors.map { anchor ->
            val predictedX = xCoefficients[0] + xCoefficients[1] * anchor.sourceX +
                xCoefficients[2] * anchor.sourceY
            val predictedY = yCoefficients[0] + yCoefficients[1] * anchor.sourceX +
                yCoefficients[2] * anchor.sourceY
            val dx = predictedX - anchor.mapX
            val dy = predictedY - anchor.mapY
            kotlin.math.sqrt(dx * dx + dy * dy)
        }
        val rms = kotlin.math.sqrt(residuals.sumOf { it * it } / anchors.size)
        // RMS alone can hide one badly misplaced landmark in a large anchor set.
        // Reject any individual outlier before a transform can become a live pose.
        if (!rms.isFinite() || rms > maxRmsError ||
            residuals.any { !it.isFinite() || it > maxAnchorError }) return null

        return MapCoordinateTransform(xCoefficients, yCoefficients, rms, anchors.size)
    }

    private fun solve(matrix: Array<DoubleArray>, vector: DoubleArray): DoubleArray? {
        val a = Array(3) { row -> DoubleArray(4) { col ->
            if (col == 3) vector[row] else matrix[row][col]
        } }
        for (pivot in 0..2) {
            var best = pivot
            for (row in pivot + 1..2) {
                if (kotlin.math.abs(a[row][pivot]) > kotlin.math.abs(a[best][pivot])) best = row
            }
            if (kotlin.math.abs(a[best][pivot]) < 1e-10) return null
            val swap = a[pivot]
            a[pivot] = a[best]
            a[best] = swap

            val divisor = a[pivot][pivot]
            for (col in pivot..3) a[pivot][col] /= divisor
            for (row in 0..2) {
                if (row == pivot) continue
                val factor = a[row][pivot]
                for (col in pivot..3) a[row][col] -= factor * a[pivot][col]
            }
        }
        return DoubleArray(3) { a[it][3] }
    }
}
