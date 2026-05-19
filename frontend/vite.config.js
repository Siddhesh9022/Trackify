import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [
        react(),
        tailwindcss(),
    ],
    server: {
        allowedHosts: [
            "supereligible-inevasible-aracely.ngrok-free.dev",
            "localhost"
        ],
        proxy: {
            "/api": {
                target: process.env.VITE_BACKEND_URL || "http://localhost:8000",
                changeOrigin: true,
                secure: false,
                rewrite: (path) => path.replace(/^\/api/, ""),
            },
        },
    }
})
