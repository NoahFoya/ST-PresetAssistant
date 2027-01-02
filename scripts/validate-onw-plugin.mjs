#!/usr/bin/env node
/**
 * Zero-dependency validator for the OpenNovelWriter plugin branch of ST-PresetAssistant.
 * Verifies manifest, patch headers/application, forbidden paths, symlinks,
 * preset-starlight.json invariants, constants cross-references, dual skill presets,
 * and build-onw-preset.mjs byte-for-byte idempotency.
 */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const ROOT = process.cwd()
const ONW_REF_DIR = '/tmp/onw-ref'
let passed = 0

function check(label, fn) {
    try {
        fn()
        console.log(`PASS  ${label}`)
        passed += 1
    } catch (err) {
        console.error(`FAIL  ${label}`)
        console.error(`      ${err instanceof Error ? err.message : String(err)}`)
        process.exitCode = 1
    }
}

function forbiddenPathReason(relPath) {
    const p = relPath.replace(/\\/g, '/').replace(/^\/+/, '')
    if (p === 'web/prisma' || p.startsWith('web/prisma/')) return 'web/prisma/'
    if (p === 'web/prisma.config.ts') return 'web/prisma.config.ts'
    if (p === 'web/package.json' || p === 'web/package-lock.json' || p === 'web/bun.lock') return p
    if (p === 'web/scripts' || p.startsWith('web/scripts/')) return 'web/scripts/'
    const base = path.posix.basename(p)
    if (!p.includes('/') && (base.startsWith('launcher') || base.startsWith('plugin'))) return `root ${base}`
    return null
}

function walkFiles(dir, baseDir = dir, results = []) {
    for (const entry of fs.readdirSync(dir)) {
        const full = path.join(dir, entry)
        const rel = path.relative(baseDir, full).replace(/\\/g, '/')
        const st = fs.lstatSync(full)
        results.push({ full, rel, isSymlink: st.isSymbolicLink(), isDir: st.isDirectory() })
        if (st.isDirectory() && !st.isSymbolicLink()) {
            walkFiles(full, baseDir, results)
        }
    }
    return results
}

function extractTsStringIdsFromBlock(text) {
    return [...text.matchAll(/'([a-z0-9_]+)'/g)].map((m) => m[1])
}

// 1. plugin.json
check('plugin.json manifest fields valid', () => {
    const raw = fs.readFileSync(path.join(ROOT, 'plugin.json'), 'utf8')
    const manifest = JSON.parse(raw)
    for (const field of ['name', 'version', 'author', 'description']) {
        assert.equal(typeof manifest[field], 'string', `missing string field: ${field}`)
        assert.ok(manifest[field].trim().length > 0, `empty field: ${field}`)
    }
    assert.equal(manifest.version, '2.0.1')
})

// 2. files/ tree safety (no symlinks, no forbidden paths)
check('files/ has zero symlinks and zero forbidden paths', () => {
    const filesDir = path.join(ROOT, 'files')
    assert.ok(fs.existsSync(filesDir), 'files/ directory missing')
    const entries = walkFiles(filesDir)
    assert.ok(entries.length > 0, 'files/ is empty')
    for (const item of entries) {
        assert.equal(item.isSymlink, false, `symlink forbidden: files/${item.rel}`)
        const reason = forbiddenPathReason(item.rel)
        assert.equal(reason, null, `forbidden path files/${item.rel} (${reason})`)
    }
})

// 3. changes.patch headers & optional git apply --check against /tmp/onw-ref
check('changes.patch uses plain diff --git headers and no forbidden paths', () => {
    const patchPath = path.join(ROOT, 'changes.patch')
    const patch = fs.readFileSync(patchPath, 'utf8')
    const headers = [...patch.matchAll(/^diff --git a\/(.+) b\/(.+)$/gm)]
    assert.ok(headers.length > 0, 'no diff --git headers found')
    assert.doesNotMatch(patch, /^rename from /m, 'renames are not allowed in changes.patch')
    assert.doesNotMatch(patch, /^rename to /m, 'renames are not allowed in changes.patch')

    const targetFiles = []
    for (const [, aPath, bPath] of headers) {
        assert.equal(aPath, bPath, `mismatched patch header paths: ${aPath} vs ${bPath}`)
        const reason = forbiddenPathReason(aPath)
        assert.equal(reason, null, `forbidden patch target: ${aPath} (${reason})`)
        targetFiles.push(aPath)
    }

    if (fs.existsSync(ONW_REF_DIR)) {
        const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'onw-patch-check-'))
        try {
            let copied = 0
            for (const rel of targetFiles) {
                const src = path.join(ONW_REF_DIR, rel)
                if (!fs.existsSync(src)) continue
                const dst = path.join(tmpDir, rel)
                fs.mkdirSync(path.dirname(dst), { recursive: true })
                fs.copyFileSync(src, dst)
                copied += 1
            }
            if (copied === targetFiles.length) {
                execFileSync('git', ['apply', '--check', '--whitespace=nowarn', patchPath], {
                    cwd: tmpDir,
                    stdio: 'pipe',
                })
            }
        } finally {
            fs.rmSync(tmpDir, { recursive: true, force: true })
        }
    }
})

// 4. preset-starlight.json invariants
const presetPath = path.join(ROOT, 'files/web/src/presets/assets/preset-starlight.json')
const preset = JSON.parse(fs.readFileSync(presetPath, 'utf8'))
const promptEntry = preset.bundle?.prompts?.[0]

check('preset-starlight.json structure and v2.0.1 metadata', () => {
    assert.equal(preset.metadata?.presetId, 'preset-starlight')
    assert.equal(preset.metadata?.revision, 2.01)
    assert.equal(preset.bundle?.prompts?.length, 1)
    assert.equal(promptEntry?.category, 'chapter_continuation')
    assert.equal(promptEntry?.messages?.length, 2)
    assert.equal(promptEntry.messages[0].role, 'system')
    assert.equal(promptEntry.messages[1].role, 'user')
    assert.equal(promptEntry.inputs?.length, 21)
    assert.equal(promptEntry.inputs[0]?.id, 'sl_extra')
    assert.equal(promptEntry.inputs[0]?.type, 'content_selection')
})

check('preset-starlight.json contains zero ST-only artifacts or triple blank lines', () => {
    const raw = fs.readFileSync(presetPath, 'utf8')
    const forbidden = [
        '{{setvar::',
        '{{getvar::',
        '{{trim}}',
        '{{user}}',
        '<chat_history>',
        '<draft>',
        '</draft>',
        '</ToBeContinue>',
    ]
    for (const token of forbidden) {
        assert.equal(raw.includes(token), false, `found forbidden token ${token} in preset-starlight.json`)
    }
    for (const msg of promptEntry.messages) {
        assert.doesNotMatch(msg.content, /\n[ \t]*\n[ \t]*\n/, `triple blank line in ${msg.role} message`)
    }
})

// 5. Cross-check constants.ts against preset-starlight.json
check('constants.ts managed IDs, factory defaults, and 5 profiles match preset options', () => {
    const constantsSrc = fs.readFileSync(path.join(ROOT, 'files/web/src/plugins/starlight-preset/constants.ts'), 'utf8')
    assert.match(constantsSrc, /export const STARLIGHT_VERSION = '2\.0\.1'/)

    const inputsById = new Map(promptEntry.inputs.map((inp) => [inp.id, inp]))

    // Check managed IDs
    const managedMatch = constantsSrc.match(/STARLIGHT_MANAGED_INPUT_IDS[^=]*=\s*\[([\s\S]*?)\]/)
    assert.ok(managedMatch, 'STARLIGHT_MANAGED_INPUT_IDS not found')
    const managedIds = extractTsStringIdsFromBlock(managedMatch[1])
    assert.equal(managedIds.length, 20, `expected 20 managed IDs, got ${managedIds.length}`)
    for (const id of managedIds) {
        assert.ok(inputsById.has(id), `managed ID missing from preset: ${id}`)
    }

    // Check factory defaults
    const defaultsMatch = constantsSrc.match(/STARLIGHT_FACTORY_DEFAULTS[^=]*=\s*\{([\s\S]*?)\n\}/)
    assert.ok(defaultsMatch, 'STARLIGHT_FACTORY_DEFAULTS not found')
    for (const line of defaultsMatch[1].split('\n')) {
        const m = line.match(/^\s*(sl_[a-z0-9_]+):\s*\{\s*kind:\s*'custom',\s*dropdownOptionIds:\s*\[([^\]]*)\]/)
        if (!m) continue
        const [, inputId, idsStr] = m
        const inp = inputsById.get(inputId)
        assert.ok(inp?.type === 'custom', `factory default targets non-custom input: ${inputId}`)
        const validOpts = new Set(inp.custom.dropdown.options.map((o) => o.id))
        for (const optId of extractTsStringIdsFromBlock(idsStr)) {
            assert.ok(validOpts.has(optId), `factory default ${inputId} references unknown option ${optId}`)
        }
    }

    // Check 5 built-in profiles
    const profilesMatch = constantsSrc.match(/STARLIGHT_BUILTIN_PROFILES[^=]*=\s*\[([\s\S]*?)\n\]/)
    assert.ok(profilesMatch, 'STARLIGHT_BUILTIN_PROFILES not found')
    const profileBlocks = [...profilesMatch[1].matchAll(/id:\s*'([a-z0-9_]+)'[\s\S]*?snapshot:\s*\{([\s\S]*?)\n\s*\},/g)]
    assert.equal(profileBlocks.length, 5, `expected 5 built-in profiles, got ${profileBlocks.length}`)
    const omittedForNonDefault = [
        'sl_pov',
        'sl_length',
        'sl_nsfw_bias',
        'sl_plot_tendency',
        'sl_personality_tendency',
        'sl_nsfw_settings',
    ]
    for (const [, profileId, snapBody] of profileBlocks) {
        const keys = []
        for (const line of snapBody.split('\n')) {
            const m = line.match(/^\s*(sl_[a-z0-9_]+):\s*\[([^\]]*)\]/)
            if (!m) continue
            const [, inputId, idsStr] = m
            keys.push(inputId)
            const inp = inputsById.get(inputId)
            assert.ok(inp?.type === 'custom', `profile ${profileId} targets non-custom input: ${inputId}`)
            const validOpts = new Set(inp.custom.dropdown.options.map((o) => o.id))
            for (const optId of extractTsStringIdsFromBlock(idsStr)) {
                assert.ok(validOpts.has(optId), `profile ${profileId}.${inputId} references unknown option ${optId}`)
            }
        }
        if (profileId === 'default') {
            assert.equal(keys.length, 14, 'default profile should specify all 14 profile keys')
        } else {
            for (const omitted of omittedForNonDefault) {
                assert.equal(keys.includes(omitted), false, `profile ${profileId} must omit ${omitted}`)
            }
        }
    }
})

// 6. Dual skill presets
check('both skill presets have valid preset.json, onw.json, and matching SKILL.md frontmatter', () => {
    const expected = [
        { id: 'skill-starlight-direct', name: '星光-Agent直写' },
        { id: 'skill-starlight-model', name: '星光-模型写作' },
    ]
    for (const { id, name } of expected) {
        const dir = path.join(ROOT, 'files/web/src/skill-presets/assets', id)
        const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'preset.json'), 'utf8'))
        assert.equal(manifest.schema, 'open-novel-writer/skill-preset')
        assert.equal(manifest.metadata?.presetId, id)
        assert.equal(manifest.metadata?.name, name)
        assert.equal(manifest.metadata?.revision, 2.01)

        const onwMeta = JSON.parse(fs.readFileSync(path.join(dir, 'skill/onw.json'), 'utf8'))
        assert.equal(onwMeta.schema, 'open-novel-writer/skill')
        assert.equal(onwMeta.category, 'ai_chat')

        const skillMd = fs.readFileSync(path.join(dir, 'skill/SKILL.md'), 'utf8')
        const fmName = skillMd.match(/^---\r?\n[\s\S]*?\bname:\s*"([^"]+)"[\s\S]*?\r?\n---/)
        assert.ok(fmName, `missing frontmatter name in ${id}/skill/SKILL.md`)
        assert.equal(fmName[1], name)
    }
})

// 7. floating-panel.tsx cross-checks
check('floating-panel.tsx references valid text.ts keys and guards customLengthDraft', () => {
    const fp = fs.readFileSync(path.join(ROOT, 'files/web/src/plugins/starlight-preset/floating-panel.tsx'), 'utf8')
    const txt = fs.readFileSync(path.join(ROOT, 'files/web/src/plugins/starlight-preset/text.ts'), 'utf8')
    const keys = [...new Set([...fp.matchAll(/\btext\.([a-zA-Z0-9_]+)/g)].map((m) => m[1]))].filter((k) => k !== 'trim')
    for (const k of keys) {
        assert.match(txt, new RegExp(`\\b${k}:`), `floating-panel.tsx uses missing text.${k}`)
    }
    assert.match(fp, /hasOwnProperty\.call\(profile\.snapshot,\s*'sl_length'\)/, 'handleApplyProfile must guard customLengthDraft clear')
})

// 8. build-onw-preset.mjs idempotency
check('build-onw-preset.mjs is byte-for-byte idempotent', () => {
    const before = fs.readFileSync(presetPath)
    execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-onw-preset.mjs')], {
        cwd: ROOT,
        stdio: 'pipe',
    })
    const after = fs.readFileSync(presetPath)
    assert.equal(Buffer.compare(before, after), 0, 'preset-starlight.json changed on rebuild')
})

// 9. Read-only upstream files unchanged vs main
check('read-only upstream files unchanged vs main (preset/, CHANGELOG.md, LICENSE, package.json)', () => {
    const diffOut = execFileSync(
        'git',
        ['diff', 'main', '--', 'preset/', 'CHANGELOG.md', 'LICENSE', 'package.json'],
        { cwd: ROOT, encoding: 'utf8' }
    )
    assert.equal(diffOut.length, 0, 'read-only upstream files modified vs main')
})

console.log(`\nSummary: ${passed} passed${process.exitCode ? ', FAILED' : ''}`)
