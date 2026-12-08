import {defineConfig} from 'vite';import react from '@vitejs/plugin-react';import {viteSingleFile} from 'vite-plugin-singlefile';
export default defineConfig({plugins:[react(),viteSingleFile()],define:{__HERO_VIDEO__:JSON.stringify(process.env.HERO_VIDEO_URL||'/hero.mp4')},build:{outDir:'dist-preview',assetsInlineLimit:100000000}});
