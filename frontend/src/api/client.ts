import axios from 'axios';

// Vite çevresel değişkenleri import.meta.env ile sunar
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// Axios Örneği Oluştur (Instance)
export const apiClient = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// İstek Müdahale Edicisi (Request Interceptor): Token Ekleme
// NOT: Token'ın localStorage'da saklandığını veya Supabase Auth Context tarafından yönetildiğini varsayıyoruz.
apiClient.interceptors.request.use((config) => {
    // GELİŞTİRME ORTAMI BYPASS (DEVELOPMENT)
    if (!localStorage.getItem('sb-session')) {
        const devToken = import.meta.env.VITE_SUPABASE_ANON_KEY;
        // Uyarı: RLS, UUID gerektiriyorsa Anon key yeterli olmayabilir.
        // Ancak, backend authMiddleware artık geçerli bir TEST_HOTEL_ID enjekte eden
        // bir NODE_ENV='development' bypass'ına sahiptir.
        if (devToken) {
            config.headers.Authorization = `Bearer ${devToken}`;
        }
    }

    const session = localStorage.getItem('sb-session');
    if (session) {
        try {
            const token = JSON.parse(session).access_token;
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
        } catch (e) {
            // yoksay
        }
    }
    return config;
});
