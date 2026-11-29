
// =====================================================
// NEXUS VR - MONITOR REMOTO
// Archivo: js/websocket.js
// =====================================================

import { WS_URL } from './api.js';

export function conectarWebSocket({
    onStatus = () => {},
    onRefresh = () => {}
} = {}) {

    let socket = null;
    let temporizador = null;
    let reintentos = 0;
    let detenido = false;

    function conectar() {

        if (detenido) return;

        onStatus('connecting', 'WebSocket: Conectando');

        try {
            socket = new WebSocket(WS_URL);

        } catch (error) {
            console.error('[WS]', error);

            programarReconexion();
            return;
        }

        socket.onopen = () => {

            reintentos = 0;

            console.log('[WS] Conexion establecida');

            onStatus('online', 'WebSocket: Conectado');

            // Recuperar resultados al conectar.
            onRefresh();
        };

        socket.onmessage = event => {

            try {

                const mensaje = JSON.parse(event.data);

                console.log('[WS] Mensaje:', mensaje);

                if (mensaje.tipo === 'vr.refresh') {

                    console.log(
                        '[WS] Actualizacion:',
                        mensaje.motivo
                    );

                    onRefresh();
                }

            } catch (error) {

                console.warn(
                    '[WS] Mensaje no reconocido',
                    error
                );
            }
        };

        socket.onerror = () => {

            onStatus('offline', 'WebSocket: Error');

            console.warn('[WS] Error de conexion');

            socket?.close();
        };

        socket.onclose = () => {

            socket = null;

            if (!detenido) {

                onStatus(
                    'offline',
                    'WebSocket: Desconectado'
                );

                programarReconexion();
            }
        };
    }

    // ==========================================
    // RECONEXION AUTOMATICA
    // ==========================================

    function programarReconexion() {

        if (detenido || temporizador !== null) return;

        reintentos++;

        const espera = Math.min(
            30000,
            2000 * Math.pow(2, reintentos - 1)
        );

        onStatus(
            'connecting',
            'WebSocket: Reconectando'
        );

        temporizador = setTimeout(() => {

            temporizador = null;
            conectar();

        }, espera);
    }

    // ==========================================
    // CERRAR CONEXION
    // ==========================================

    function desconectar() {

        detenido = true;

        clearTimeout(temporizador);

        if (socket) {
            socket.close();
            socket = null;
        }
    }

    conectar();

    return {
        desconectar,

        conectado() {
            return socket?.readyState === WebSocket.OPEN;
        }
    };
}
