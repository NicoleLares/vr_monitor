
// =====================================================
// NEXUS VR - PRACTICA 3.3
// API DEL MONITOR REMOTO
// Vercel + FastAPI + WebSocket seguro
// Archivo: js/api.js
// =====================================================

// =====================================================
// DIRECCIONES PUBLICAS
// =====================================================

export const API_URL =
    'https://vrproxy-two.vercel.app/api/proxy';

export const WS_URL =
    'wss://nexus-vr-nicole.duckdns.org/ws';

// =====================================================
// CONSULTAS HTTPS
// =====================================================

async function request(ruta) {

    const url = new URL(API_URL);

    url.searchParams.set('path', ruta);

    const controller = new AbortController();

    const timeout = setTimeout(
        () => controller.abort(),
        20000
    );

    try {

        const respuesta = await fetch(
            url,
            {
                method: 'GET',

                cache: 'no-store',

                signal: controller.signal,

                headers: {
                    'Accept': 'application/json'
                }
            }
        );

        const resultado = await respuesta.json();

        if (
            !respuesta.ok ||
            resultado.success === false
        ) {

            throw new Error(
                typeof resultado.detail === 'string'
                    ? resultado.detail
                    : `Error HTTP ${respuesta.status}`
            );
        }

        return resultado;

    } catch (error) {

        console.error(
            '[NEXUS MONITOR API]',
            ruta,
            error.message
        );

        throw error;

    } finally {

        clearTimeout(timeout);
    }
}

// =====================================================
// VERIFICAR ESTADO DEL SERVIDOR
// =====================================================

export async function verificarConexion() {

    return request('/health');
}

// =====================================================
// CONSULTAR INTENTOS
// =====================================================

export async function obtenerIntentos() {

    return request('/api/intentos');
}

// =====================================================
// CONSULTAR DASHBOARD
// =====================================================

export async function obtenerDashboard(idIntento) {

    return request(
        `/api/intentos/${idIntento}/dashboard`
    );
}

// =====================================================
// CONSULTAR HISTORIAL DE EVENTOS
// =====================================================

export async function obtenerEventos(idIntento) {

    return request(
        `/api/intentos/${idIntento}/eventos`
    );
}
