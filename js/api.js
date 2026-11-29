// =====================================================
// NEXUS VR - MONITOR REMOTO
// Archivo: js/api.js
// =====================================================

export const API_URL = 'http://127.0.0.1:18000';
export const WS_URL = 'ws://127.0.0.1:18000/ws';

// =====================================================
// PETICIONES HTTP
// =====================================================

async function request(ruta) {
    const controller = new AbortController();

    const timeout = setTimeout(
        () => controller.abort(),
        15000
    );

    try {
        const response = await fetch(
            `${API_URL}${ruta}`,
            {
                method: 'GET',
                cache: 'no-store',
                signal: controller.signal
            }
        );

        if (!response.ok) {
            throw new Error(`Error HTTP ${response.status}`);
        }

        const data = await response.json();

        if (data.success === false) {
            throw new Error(
                data.detail || 'Error en la API'
            );
        }

        return data;

    } finally {
        clearTimeout(timeout);
    }
}

// =====================================================
// ESTADO DEL SERVIDOR
// =====================================================

export function verificarConexion() {
    return request('/health');
}

// =====================================================
// CONSULTAR INTENTOS
// =====================================================

export function obtenerIntentos() {
    return request('/api/intentos');
}

// =====================================================
// CONSULTAR DASHBOARD
// =====================================================

export function obtenerDashboard(idIntento) {
    return request(
        `/api/intentos/${idIntento}/dashboard`
    );
}

// =====================================================
// CONSULTAR EVENTOS
// =====================================================

export function obtenerEventos(idIntento) {
    return request(
        `/api/intentos/${idIntento}/eventos`
    );
}