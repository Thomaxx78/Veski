import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        app: 'app.html',
        style: 'style-guide.html',
        tear: 'tear-test.html',
      },
    },
  },
})
