package expo.modules.pagetext

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.media.ExifInterface
import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Printed and handwritten text on a page photo, with where each piece is.
 * Returns lines and their words with boxes as fractions of the UPRIGHT image
 * (0..1): camera photos are often stored sideways with an EXIF rotation, and
 * positions must match what the user sees and what the cropper produces.
 */
class PageTextModule : Module() {
  /** Decode and apply the EXIF orientation, so the bitmap is the way the photo is shown. */
  private fun uprightBitmap(path: String): Bitmap? {
    val raw = BitmapFactory.decodeFile(path) ?: return null
    val degrees = try {
      when (ExifInterface(path).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
        ExifInterface.ORIENTATION_ROTATE_90 -> 90f
        ExifInterface.ORIENTATION_ROTATE_180 -> 180f
        ExifInterface.ORIENTATION_ROTATE_270 -> 270f
        else -> 0f
      }
    } catch (e: Exception) {
      0f
    }
    if (degrees == 0f) return raw
    val rotated = Bitmap.createBitmap(raw, 0, 0, raw.width, raw.height, Matrix().apply { postRotate(degrees) }, true)
    if (rotated != raw) raw.recycle()
    return rotated
  }

  /**
   * Share of dark pixels in the inner part of one cell (fractions of the image).
   * The inner part leaves out the cell's printed border; "dark" is relative to the
   * paper around it (its bright pixels), so shade and uneven light don't count as ink.
   */
  private fun inkIn(bitmap: Bitmap, rect: Map<String, Double>): Double {
    val w = bitmap.width
    val h = bitmap.height
    val x = (rect["x"] ?: 0.0) * w
    val y = (rect["y"] ?: 0.0) * h
    val cw = (rect["w"] ?: 0.0) * w
    val ch = (rect["h"] ?: 0.0) * h
    if (cw < 2 || ch < 2) return 0.0
    // Sample at most about 48 x 48 points of the cell, whatever the photo's size.
    val step = maxOf(1, (maxOf(cw, ch) / 48).toInt())
    fun lum(px: Int, py: Int): Int {
      val c = bitmap.getPixel(px.coerceIn(0, w - 1), py.coerceIn(0, h - 1))
      return (((c shr 16) and 0xff) * 299 + ((c shr 8) and 0xff) * 587 + (c and 0xff) * 114) / 1000
    }
    // Paper level: the bright end of the whole cell.
    val all = ArrayList<Int>()
    var py = y.toInt()
    while (py < (y + ch).toInt()) {
      var px = x.toInt()
      while (px < (x + cw).toInt()) { all.add(lum(px, py)); px += step }
      py += step
    }
    if (all.isEmpty()) return 0.0
    all.sort()
    val paper = all[(all.size * 0.85).toInt().coerceAtMost(all.size - 1)]
    val dark = paper * 0.6
    // Ink: dark points in the inner part, away from the printed border.
    val ix0 = x + cw * 0.22; val ix1 = x + cw * 0.78
    val iy0 = y + ch * 0.22; val iy1 = y + ch * 0.78
    var n = 0
    var inked = 0
    py = iy0.toInt()
    while (py < iy1.toInt()) {
      var px = ix0.toInt()
      while (px < ix1.toInt()) {
        n++
        if (lum(px, py) < dark) inked++
        px += step
      }
      py += step
    }
    return if (n == 0) 0.0 else inked.toDouble() / n
  }

  override fun definition() = ModuleDefinition {
    Name("PageText")

    // Tick boxes: the share of ink in each cell, measured instead of read (packages/forms/src/ticks.ts).
    AsyncFunction("ink") { uri: String, rects: List<Map<String, Double>>, promise: Promise ->
      val path = Uri.parse(uri).path ?: uri
      val bitmap = uprightBitmap(path)
      if (bitmap == null) {
        promise.reject("ERR_PAGE_TEXT_IMAGE", "Could not read image $uri", null)
        return@AsyncFunction
      }
      try {
        promise.resolve(rects.map { inkIn(bitmap, it) })
      } finally {
        bitmap.recycle()
      }
    }

    AsyncFunction("recognize") { uri: String, promise: Promise ->
      val path = Uri.parse(uri).path ?: uri
      val bitmap = uprightBitmap(path)
      if (bitmap == null) {
        promise.reject("ERR_PAGE_TEXT_IMAGE", "Could not read image $uri", null)
        return@AsyncFunction
      }
      val w = bitmap.width.toDouble()
      val h = bitmap.height.toDouble()
      val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
      recognizer.process(InputImage.fromBitmap(bitmap, 0))
        .addOnSuccessListener { result ->
          fun box(r: android.graphics.Rect?): Map<String, Double>? = r?.let {
            mapOf("x" to it.left / w, "y" to it.top / h, "w" to it.width() / w, "h" to it.height() / h)
          }
          val lines = result.textBlocks.flatMap { block ->
            block.lines.mapNotNull { line ->
              val rect = box(line.boundingBox) ?: return@mapNotNull null
              mapOf(
                "text" to line.text,
                "rect" to rect,
                "words" to line.elements.mapNotNull { e ->
                  box(e.boundingBox)?.let { mapOf("text" to e.text, "rect" to it) }
                },
              )
            }
          }
          bitmap.recycle()
          recognizer.close()
          promise.resolve(lines)
        }
        .addOnFailureListener { e ->
          bitmap.recycle()
          recognizer.close()
          promise.reject("ERR_PAGE_TEXT", e.message ?: "Text recognition failed", e)
        }
    }
  }
}
