#!/usr/bin/env node
/**
 * On-demand incremental offline HD voice generator for Toy Claw Park (316 toys).
 *
 * Reads all entries from web/edu/catalog.js and synthesizes toddler-friendly English
 * clips into web/assets/edu-voices/<toyId>.<m4a|ogg>, plus writes web/edu/voice-manifest.json.
 *
 * Never runs automatically during `npm run bundle`; run manually whenever you want
 * to generate or refresh an offline neural voice pack for native macOS / iPad / Android builds.
 *
 * Usage:
 *   node art/generate-edu-voices.mjs --dry-run --limit=5
 *   node art/generate-edu-voices.mjs --provider=edge --voice=en-US-AnaNeural --format=m4a
 *   node art/generate-edu-voices.mjs --provider=openai --voice=nova --format=both
 *   node art/generate-edu-voices.mjs --only=fire,racer,dinoTrex --force
 */
import { existsSync } from 'node:fs';
import { mkdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { EDU_CATALOG } from '../web/edu/catalog.js';

const execFileAsync = promisify(execFile);
const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
  const opts = {
    provider: 'edge',
    voice: null,
    model: 'gpt-4o-mini-tts',
    rate: '-10%',
    pitch: '+2Hz',
    format: process.platform === 'darwin' ? 'm4a' : 'ogg',
    outDir: join(project, 'web/assets/edu-voices'),
    manifestPath: join(project, 'web/edu/voice-manifest.json'),
    only: null,
    limit: 0,
    concurrency: 4,
    force: false,
    dryRun: false,
    help: false,
  };
  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--force') opts.force = true;
    else if (arg === '--dry-run') opts.dryRun = true;
    else if (arg.startsWith('--provider=')) opts.provider = arg.slice(11).toLowerCase();
    else if (arg.startsWith('--voice=')) opts.voice = arg.slice(8);
    else if (arg.startsWith('--model=')) opts.model = arg.slice(8);
    else if (arg.startsWith('--rate=')) opts.rate = arg.slice(7);
    else if (arg.startsWith('--pitch=')) opts.pitch = arg.slice(8);
    else if (arg.startsWith('--format=')) opts.format = arg.slice(9).toLowerCase();
    else if (arg.startsWith('--out=')) opts.outDir = resolve(process.cwd(), arg.slice(6));
    else if (arg.startsWith('--only=')) opts.only = new Set(arg.slice(7).split(',').map(s => s.trim()).filter(Boolean));
    else if (arg.startsWith('--limit=')) opts.limit = Math.max(0, Number(arg.slice(8)) || 0);
    else if (arg.startsWith('--concurrency=')) opts.concurrency = Math.max(1, Math.min(8, Number(arg.slice(14)) || 4));
  }
  if (!opts.voice) opts.voice = opts.provider === 'openai' ? 'nova' : 'en-US-AnaNeural';
  return opts;
}

async function hasBinary(cmd, args = ['--version']) {
  try {
    await execFileAsync(cmd, args, { timeout: 6000 });
    return true;
  } catch {
    return false;
  }
}

async function detectEdgeCli() {
  if (await hasBinary('edge-tts', ['--help'])) return { cmd: 'edge-tts', prefix: [] };
  if (await hasBinary('python3', ['-m', 'edge_tts', '--help'])) return { cmd: 'python3', prefix: ['-m', 'edge_tts'] };
  return null;
}

async function synthesizeMp3(text, mp3Path, opts, edgeCli) {
  if (opts.provider === 'openai') {
    const key = process.env.OPENAI_API_KEY;
    if (!key) throw new Error('Missing OPENAI_API_KEY environment variable for --provider=openai');
    const res = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: opts.model,
        voice: opts.voice,
        input: text,
        response_format: 'mp3',
        speed: 0.92,
      }),
    });
    if (!res.ok) throw new Error(`OpenAI TTS HTTP ${res.status}: ${await res.text()}`);
    await writeFile(mp3Path, Buffer.from(await res.arrayBuffer()));
    return;
  }
  if (!edgeCli) {
    throw new Error('edge-tts not found. Install via: pip3 install edge-tts (or use --provider=openai with OPENAI_API_KEY).');
  }
  await execFileAsync(edgeCli.cmd, [
    ...edgeCli.prefix,
    '--voice', opts.voice,
    '--rate', opts.rate,
    '--pitch', opts.pitch,
    '--text', text,
    '--write-media', mp3Path,
  ], { timeout: 30000 });
}

async function convertAudio(mp3Path, targetPath, ext, tools) {
  if (ext === 'm4a') {
    if (tools.afconvert) {
      await execFileAsync('/usr/bin/afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '48000', mp3Path, targetPath], { timeout: 20000 });
      return;
    }
    if (tools.ffmpeg) {
      await execFileAsync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mp3Path, '-c:a', 'aac', '-b:a', '48k', '-ac', '1', targetPath], { timeout: 20000 });
      return;
    }
    throw new Error('Neither /usr/bin/afconvert nor ffmpeg is available to encode .m4a');
  }
  if (ext === 'ogg') {
    if (!tools.ffmpeg) throw new Error('ffmpeg is required to encode .ogg (install via: brew install ffmpeg)');
    await execFileAsync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mp3Path, '-c:a', 'libopus', '-b:a', '32k', '-ac', '1', targetPath], { timeout: 20000 });
    return;
  }
  throw new Error(`Unsupported format: ${ext}`);
}

function buildSpokenScript(meta) {
  const word = String(meta.en || '').trim();
  const phrase = String(meta.phrase || '').trim();
  if (!phrase) return `${word}!`;
  if (phrase.toLowerCase().startsWith(word.toLowerCase())) return phrase;
  return `${word}! ${phrase}`;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(`Toy Claw Park - Offline HD Edu Voice Generator
Usage:
  node art/generate-edu-voices.mjs [options]

Options:
  --provider=edge|openai    TTS engine (default: edge)
  --voice=<name>            Voice ID (default: en-US-AnaNeural for edge, nova for openai)
  --format=m4a|ogg|both     Output audio format (default: m4a on macOS, ogg elsewhere)
  --out=<dir>               Output folder (default: web/assets/edu-voices)
  --only=id1,id2            Generate only specific toy IDs
  --limit=N                 Max number of entries to process
  --concurrency=N           Parallel jobs 1..8 (default: 4)
  --force                   Overwrite already generated audio files
  --dry-run                 Preview planned entries without calling TTS or writing audio`);
    return;
  }

  const allEntries = Object.entries(EDU_CATALOG);
  let entries = opts.only ? allEntries.filter(([id]) => opts.only.has(id)) : allEntries;
  if (opts.limit > 0) entries = entries.slice(0, opts.limit);
  const formats = opts.format === 'both' ? ['m4a', 'ogg'] : [opts.format];

  console.log(`Catalog total: ${allEntries.length} toys; selected: ${entries.length}; provider=${opts.provider} (${opts.voice}); formats=${formats.join(',')}`);

  if (opts.dryRun) {
    for (const [id, meta] of entries.slice(0, 10)) {
      console.log(`  [dry-run] ${id} -> ${formats.map(f => `${id}.${f}`).join(', ')} | "${buildSpokenScript(meta)}"`);
    }
    if (entries.length > 10) console.log(`  ... and ${entries.length - 10} more`);
    return;
  }

  const edgeCli = opts.provider === 'edge' ? await detectEdgeCli() : null;
  if (opts.provider === 'edge' && !edgeCli) {
    console.error('ERROR: edge-tts is not installed. Run `pip3 install edge-tts` or pass `--provider=openai` with `OPENAI_API_KEY`.');
    process.exit(1);
  }
  const tools = {
    afconvert: existsSync('/usr/bin/afconvert'),
    ffmpeg: await hasBinary('ffmpeg', ['-version']),
  };

  await mkdir(opts.outDir, { recursive: true });
  let existingManifest = { version: 1, provider: opts.provider, voice: opts.voice, format: opts.format, clips: {} };
  try {
    const parsed = JSON.parse(await readFile(opts.manifestPath, 'utf8'));
    if (parsed && typeof parsed.clips === 'object') existingManifest = parsed;
  } catch { /* Start a fresh manifest. */ }

  const clips = { ...existingManifest.clips };
  let generated = 0, skipped = 0, failed = 0, cursor = 0;

  async function worker() {
    while (cursor < entries.length) {
      const idx = cursor++;
      const [id, meta] = entries[idx];
      const text = buildSpokenScript(meta);
      const missingFormats = formats.filter(ext => opts.force || !existsSync(join(opts.outDir, `${id}.${ext}`)));
      if (!missingFormats.length) {
        skipped++;
        const clipMeta = { ...(clips[id] || {}), text };
        for (const ext of formats) {
          clipMeta[ext] = `${id}.${ext}`;
          if (!clipMeta.file) clipMeta.file = `${id}.${ext}`;
        }
        clips[id] = clipMeta;
        continue;
      }
      const tmpMp3 = join(opts.outDir, `.${id}.tmp.mp3`);
      try {
        await synthesizeMp3(text, tmpMp3, opts, edgeCli);
        const clipMeta = { ...(clips[id] || {}), text };
        let totalBytes = 0;
        for (const ext of missingFormats) {
          const dest = join(opts.outDir, `${id}.${ext}`);
          await convertAudio(tmpMp3, dest, ext, tools);
          const info = await stat(dest);
          totalBytes += info.size;
          clipMeta[ext] = `${id}.${ext}`;
          clipMeta.file = clipMeta.m4a || clipMeta.ogg || `${id}.${ext}`;
        }
        clipMeta.bytes = totalBytes;
        clips[id] = clipMeta;
        generated++;
        if ((generated + skipped) % 20 === 0 || generated + skipped === entries.length) {
          console.log(`Progress: ${generated + skipped}/${entries.length} (generated=${generated}, skipped=${skipped}, failed=${failed})`);
        }
      } catch (err) {
        failed++;
        console.error(`Failed [${id}]: ${err.message}`);
      } finally {
        await unlink(tmpMp3).catch(() => {});
      }
    }
  }

  await Promise.all(Array.from({ length: opts.concurrency }, worker));

  const nextManifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    provider: opts.provider,
    voice: opts.voice,
    format: opts.format,
    clips,
  };
  await writeFile(opts.manifestPath, JSON.stringify(nextManifest, null, 2) + '\n', 'utf8');
  console.log(`Done! generated=${generated}, skipped=${skipped}, failed=${failed}. Manifest: ${opts.manifestPath}`);
  if (failed > 0) process.exitCode = 1;
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
