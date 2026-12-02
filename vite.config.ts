import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { softwareMarkdown } from './build/softwareMarkdown.ts'

export default defineConfig(({ command }) => {
  return {
    base: command === 'build' ? './' : '/',
    plugins: [
      softwareMarkdown(),
      vue(),
      {
        name: 'share-geometry-worker-dependencies',
        apply: 'build',
        applyToEnvironment: environment => environment.name === 'client',
        enforce: 'pre',
        load(id) {
          const query = '?worker&url'
          if (!id.endsWith('/identityGeometry.worker.ts' + query)) return
          // Bundle this module worker in the client graph so both contexts can
          // fetch the same hashed Three.js and geometry modules from the cache.
          const referenceId = this.emitFile({ type: 'chunk', id: id.slice(0, -query.length) })
          return `export default import.meta.ROLLDOWN_FILE_URL_${referenceId}`
        },
      },
    ],
    build: {
      // Current Chromium, Gecko and WebKit support these natively; no legacy
      // module-preload observer or IE compatibility bundle is needed.
      target: 'es2022',
      modulePreload: { polyfill: false },
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                // Keep Three's core separate from its WebGL renderer. Both stay
                // behind the scene imports and are shared by the two canvases.
                name: 'three-core',
                test: /[/\\]three[/\\]build[/\\]three\.core\.js$/,
                includeDependenciesRecursively: false,
              },
            ],
          },
        },
      },
    },
    ssgOptions: {
      dirStyle: 'nested',
      // Vue already condenses templates. A second whitespace pass changes text
      // nodes and defeats deterministic hydration of the generated HTML.
      formatting: 'none',
    },
  }
})
