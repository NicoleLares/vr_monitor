// =====================================================
// NEXUS VR - PRACTICA 3.3
// API DEL MONITOR REMOTO
// =====================================================

export const API_URL =
    'https://vrproxy-two.vercel.app/api/proxy';

export const WS_URL =
    'wss://nexus-vr-nicole.duckdns.org/ws/monitor';

async function request(ruta) {

    const url = new URL(API_URL);
    url.searchParams.set('path', ruta);

    const controller = new AbortController();

    const timeout = setTimeout(
        () => controller.abort(),
        20000
    );

    try {

        const respuesta = await fetch(url, {
            method: 'GET',
            cache: 'no-store',
            signal: controller.signal,
            headers: {
                'Accept': 'application/json'
            }
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok || resultado?.success === false) {
            throw new Error(
                typeof resultado?.detail === 'string'
                    ? resultado.detail
                    : `Error HTTP ${respuesta.status}`
            );
        }

        return resultado;

    } finally {

        clearTimeout(timeout);
    }
}

export async function verificarConexion() {
    return request('/api/ready');
}

export async function obtenerIntentos() {

    const intentos = await request('/api/intentos/ultimos');

    if (!Array.isArray(intentos)) {
        throw new Error('Historial no valido');
    }

    return {
        success: true,
        total: intentos.length,
        intentos
    };
}

export async function obtenerDashboard(idIntento) {
    return request(
        `/api/intentos/${idIntento}/dashboard`
    );
}

export async function obtenerEventos(idIntento) {

    const respuesta = await request(
        `/api/intentos/${idIntento}/eventos`
    );

    if (Array.isArray(respuesta)) {
        return {
            success: true,
            id_intento: idIntento,
            total: respuesta.length,
            eventos: respuesta
        };
    }

    return respuesta;
}
