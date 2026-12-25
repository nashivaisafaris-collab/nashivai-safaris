import { execFile } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import sharp from 'sharp'

const execFileAsync = promisify(execFile)

// Avoid holding file descriptor caches across transient buffers (especially on Windows)
sharp.cache(false)

const MAX_IMAGE_EDGE = 1920
const MAX_POSTER_WIDTH = 1280
const FFMPEG_TIMEOUT_MS = 90_000

export interface ImageOptimizationResult {
  buffer: Buffer
  ext: string
  originalBytes: number
  optimizedBytes: number
  converted: boolean
}

export interface VideoOptimizationResult {
  buffer: Buffer
  ext: string
  posterBuffer?: Buffer
  originalBytes: number
  optimizedBytes: number
  converted: boolean
}

export async function optimizeUploadedImage(
  buffer: Buffer,
  originalExt: string,
): Promise<ImageOptimizationResult> {
  const cleanExt = originalExt.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'webp'
  const originalBytes = buffer.length

  try {
    const isGif = cleanExt === 'gif'
    const meta = await sharp(buffer, { animated: isGif }).metadata()
    const isAnimated = Boolean(meta.pages && meta.pages > 1)

    let optimized: Buffer
    if (isAnimated) {
      optimized = await sharp(buffer, { animated: true })
        .webp({ quality: 80, effort: 4 })
        .toBuffer()
    } else {
      optimized = await sharp(buffer)
        .rotate()
        .resize({
          width: MAX_IMAGE_EDGE,
          height: MAX_IMAGE_EDGE,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: 82, effort: 5 })
        .toBuffer()
    }

    const oversized =
      (meta.width ?? 0) > MAX_IMAGE_EDGE || (meta.height ?? 0) > MAX_IMAGE_EDGE
    const shouldUseOptimized =
      optimized.length > 512 &&
      (cleanExt !== 'webp' || oversized || optimized.length < originalBytes)

    if (shouldUseOptimized) {
      return {
        buffer: optimized,
        ext: 'webp',
        originalBytes,
        optimizedBytes: optimized.length,
        converted: cleanExt !== 'webp',
      }
    }
  } catch {
    // Graceful fallback: store original file unmodified if decoding fails
  }

  return {
    buffer,
    ext: cleanExt,
    originalBytes,
    optimizedBytes: originalBytes,
    converted: false,
  }
}

async function extractVideoPoster(videoPath: string, tmpDir: string): Promise<Buffer | undefined> {
  const pngPath = join(tmpDir, 'poster.png')
  for (const seek of ['00:00:00.5', '00:00:00.0']) {
    try {
      await execFileAsync(
        'ffmpeg',
        [
          '-y',
          '-loglevel',
          'error',
          '-ss',
          seek,
          '-i',
          videoPath,
          '-vframes',
          '1',
          '-f',
          'image2',
          pngPath,
        ],
        { timeout: 20_000, windowsHide: true },
      )
      if (statSync(pngPath).size > 512) {
        const pngBuf = readFileSync(pngPath)
        const webpPoster = await sharp(pngBuf)
          .resize({ width: MAX_POSTER_WIDTH, withoutEnlargement: true })
          .webp({ quality: 78, effort: 5 })
          .toBuffer()
        if (webpPoster.length > 512) return webpPoster
      }
    } catch {
      // Try fallback seek position
    }
  }
  return undefined
}

export async function optimizeUploadedVideo(
  buffer: Buffer,
  originalExt: string,
): Promise<VideoOptimizationResult> {
  const cleanExt = originalExt.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'mp4'
  const originalBytes = buffer.length
  const tmpDir = mkdtempSync(join(tmpdir(), 'nashivai-media-'))

  try {
    const inputPath = join(tmpDir, `input.${cleanExt}`)
    const outputPath = join(tmpDir, 'output.mp4')
    writeFileSync(inputPath, buffer)

    let finalBuffer = buffer
    let finalExt = cleanExt
    let converted = false
    let posterSourcePath = inputPath

    try {
      await execFileAsync(
        'ffmpeg',
        [
          '-y',
          '-loglevel',
          'error',
          '-i',
          inputPath,
          '-map',
          '0:v:0',
          '-map',
          '0:a?',
          '-c:v',
          'libx264',
          '-preset',
          'medium',
          '-tune',
          'film',
          '-profile:v',
          'high',
          '-level',
          '4.1',
          '-crf',
          '22',
          '-maxrate',
          '3800k',
          '-bufsize',
          '7600k',
          '-x264-params',
          'aq-mode=3:aq-strength=0.9:deblock=-1,-1',
          '-vf',
          "scale='min(1920,iw)':'min(1920,ih)':force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2",
          '-pix_fmt',
          'yuv420p',
          '-c:a',
          'aac',
          '-b:a',
          '112k',
          '-movflags',
          '+faststart',
          outputPath,
        ],
        { timeout: FFMPEG_TIMEOUT_MS, windowsHide: true },
      )

      const outSize = statSync(outputPath).size
      const mustConvert = cleanExt !== 'mp4'
      const worthKeeping = outSize > 10_000 && (mustConvert || outSize <= originalBytes * 1.02)

      if (worthKeeping) {
        finalBuffer = readFileSync(outputPath)
        finalExt = 'mp4'
        converted = mustConvert
        posterSourcePath = outputPath
      }
    } catch {
      // Graceful fallback if ffmpeg is unavailable or transcoding times out
    }

    const posterBuffer = await extractVideoPoster(posterSourcePath, tmpDir)

    return {
      buffer: finalBuffer,
      ext: finalExt,
      posterBuffer,
      originalBytes,
      optimizedBytes: finalBuffer.length,
      converted,
    }
  } finally {
    try {
      rmSync(tmpDir, { recursive: true, force: true })
    } catch {
      // Best-effort cleanup
    }
  }
}
