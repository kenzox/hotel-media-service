/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                brand: {
                    50: '#F0F9FF',  // Very light blue for backgrounds
                    100: '#E0F2FE', // Light blue for hover states
                    500: '#3B82F6', // Primary blue
                    600: '#2563EB', // Darker blue for active states/buttons
                    900: '#1E3A8A', // Deep blue for text
                }
            },
            borderRadius: {
                'xl': '1rem',
                '2xl': '1.5rem',
                '3xl': '2rem',
            }
        },
    },
    plugins: [],
}
