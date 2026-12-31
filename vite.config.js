import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

function offlineShellPlugin() {
  return {
    name: 'ruben-offline-shell',
    apply: 'build',
    writeBundle(outputOptions, bundle) {
      const chunks = Object.values(bundle).filter((file) => file.type === 'chunk')
      const entry = chunks.find((chunk) => chunk.isEntry)
      if (!entry) throw new Error('The offline shell could not find the application entry chunk.')

      const files = new Set([
        '/',
        '/manifest.webmanifest',
        '/favicon.svg',
        '/icons/ruben-192.svg',
        '/icons/ruben-512.svg',
      ])
      const visited = new Set()
      function includeStaticDependencies(chunk) {
        if (visited.has(chunk.fileName)) return
        visited.add(chunk.fileName)
        files.add(`/${chunk.fileName}`)
        chunk.viteMetadata?.importedCss?.forEach((file) => files.add(`/${file}`))
        chunk.imports.forEach((fileName) => {
          const dependency = bundle[fileName]
          if (dependency?.type === 'chunk') includeStaticDependencies(dependency)
        })
      }

      includeStaticDependencies(entry)
      const offlineRoutes = [
        '/src/app/StartPage.jsx',
        '/src/pages/Login.jsx',
        '/src/pages/Planner.jsx',
        '/src/pages/Offline.jsx',
      ]
      for (const route of offlineRoutes) {
        const chunk = chunks.find((candidate) =>
          candidate.facadeModuleId?.replaceAll('\\', '/').endsWith(route))
        if (!chunk) throw new Error(`The offline shell could not find ${route}.`)
        includeStaticDependencies(chunk)
      }

      const authChunk = chunks.find((chunk) =>
        Object.keys(chunk.modules).some((moduleId) =>
          moduleId.replaceAll('\\', '/').includes('/node_modules/@firebase/auth/')))
      if (!authChunk) throw new Error('The offline shell could not find the Firebase Auth chunk.')
      includeStaticDependencies(authChunk)
      Object.values(bundle)
        .filter((file) => file.type === 'asset' && /\.(?:woff2|png)$/.test(file.fileName))
        .forEach((file) => files.add(`/${file.fileName}`))

      const version = entry.fileName.split('/').pop().replace(/\.js$/, '')
      const sourcePath = resolve('public/firebase-messaging-sw.js')
      const source = readFileSync(sourcePath, 'utf8')
      const versionedWorker = source
        .replace("const SHELL_CACHE = 'ruben-shell-dev'", `const SHELL_CACHE = 'ruben-shell-${version}'`)
        .replace(/const SHELL_FILES = \[[\s\S]*?\n\]/, `const SHELL_FILES = ${JSON.stringify([...files])}`)
      if (versionedWorker === source) {
        throw new Error('The offline shell cache settings could not be generated.')
      }

      const outputDirectory = outputOptions.dir ?? 'dist'
      writeFileSync(resolve(outputDirectory, 'firebase-messaging-sw.js'), versionedWorker)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    offlineShellPlugin(),
  ],
})
