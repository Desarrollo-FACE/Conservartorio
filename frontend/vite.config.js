import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        login: resolve(__dirname, 'login.html'),
        usuarios: resolve(__dirname, 'usuarios.html'),
        cursos: resolve(__dirname, 'cursos.html'),
        cursoAlumnos: resolve(__dirname, 'curso-alumnos.html'),
        alumnos: resolve(__dirname, 'alumnos.html'),
        buscarAlumno: resolve(__dirname, 'buscar-alumno.html'),
      },
    },
  },
  server: {
    proxy: {
      '/api': {
        target: process.env.VITE_BACKEND_URL || 'http://backend:3000',
        changeOrigin: true,
      },
    },
  },
});
