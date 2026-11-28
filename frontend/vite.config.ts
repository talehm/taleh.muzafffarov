import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [
    vue({
      template: {
        // <city-scene> is the three.js web component from src/scene/city-scene.js.
        compilerOptions: { isCustomElement: tag => tag === 'city-scene' },
      },
    }),
  ],
});
