import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' keeps every asset path relative, so the site works at a domain root
// (ahmedyahia.com) and in a repository subpath (username.github.io/portfolio) alike.
export default defineConfig({
    base: './',
    plugins: [react()],
});
