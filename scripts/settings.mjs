// Loads site-settings.env (a normal, visible file) into the build. Values already set by the host or a .env file win.
import { readFileSync } from 'node:fs'
try {
  for (const l of readFileSync(new URL('../site-settings.env', import.meta.url), 'utf8').split(/\r?\n/)) {
    const m = l.match(/^\s*(VITE_[A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
    if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2]
  }
} catch { /* file missing: the build check will say which settings are missing */ }
