// =====================================================
// NEXUS VR - PRACTICA 3.3
// WEBSOCKET SEGURO CON SNAPSHOTS
// =====================================================

import { WS_URL } from './api.js';

export function conectarWebSocket({
    onStatus = () => {},
    onRefresh = () => {},
    onSnapshot = null
} = {}) {

    let socket = null;
    let temporizador = null;
    let vigilancia = null;
    let reintentos = 0;
    let detenido = false;
    let ultimaSecuencia = 0;
    let ultimoMensaje = 0;

    const eventosPermitidos = new Set([
        'snapshot',
        'intento_iniciado',
        'clasificacion_registrada',
        'intento_finalizado',
        'intento_cancelado'
    ]);

    function detenerVigilancia() {
        clearInterval(vigilancia);
        vigilancia = null;
    }

    function ejecutar(callback, datos) {
        Promise.resolve()
            .then(() => callback(datos))
            .catch(error => {
                console.error('[WS] Actualizacion:', error);
            });
    }

    function conectar() {

        if (detenido || socket) return;

        ultimaSecuencia = 0;

        onStatus(
            'connecting',
            'WebSocket: Conectando'
        );

        let conexion;

        try {
            conexion = new WebSocket(WS_URL);
            socket = conexion;

        } catch (error) {
            console.error('[WS]', error);
            programarReconexion();
            return;
        }

        conexion.onopen = () => {

            if (socket !== conexion || detenido) return;

            ultimoMensaje = Date.now();

            detenerVigilancia();

            vigilancia = setInterval(() => {

                if (Date.now() - ultimoMensaje > 45000) {

                    console.warn('[WS] Heartbeat agotado');

                    conexion.close();
                }

            }, 5000);
        };

        conexion.onmessage = event => {

            if (socket !== conexion || detenido) return;

            try {

                const mensaje = JSON.parse(event.data);

                const secuencia = Number(mensaje.secuencia);

                if (
                    !Number.isSafeInteger(secuencia) ||
                    secuencia <= ultimaSecuencia
                ) {
                    return;
                }

                ultimaSecuencia = secuencia;
                ultimoMensaje = Date.now();

                if (mensaje.evento === 'heartbeat') {
                    return;
                }

                if (!eventosPermitidos.has(mensaje.evento)) {
                    return;
                }

                if (
                    !Array.isArray(mensaje.contenedores) ||
                    !Array.isArray(mensaje.ultimos_intentos)
                ) {
                    console.warn('[WS] Snapshot incompleto');
                    return;
                }

                reintentos = 0;

                onStatus(
                    'online',
                    'WebSocket: Conectado'
                );

                console.log(
                    '[WS]',
                    mensaje.evento,
                    'Secuencia:',
                    secuencia
                );

                if (typeof onSnapshot === 'function') {

                    ejecutar(onSnapshot, mensaje);

                } else {

                    ejecutar(onRefresh, mensaje);
                }

            } catch (error) {

                console.warn(
                    '[WS] Mensaje no reconocido',
                    error
                );
            }
        };

        conexion.onerror = () => {

            if (socket !== conexion || detenido) return;

            onStatus(
                'offline',
                'WebSocket: Error'
            );

            conexion.close();
        };

        conexion.onclose = () => {

            if (socket !== conexion) return;

            socket = null;

            detenerVigilancia();

            if (!detenido) {

                onStatus(
                    'offline',
                    'WebSocket: Desconectado'
                );

                programarReconexion();
            }
        };
    }

    // =================================================
    // RECONEXION EXPONENCIAL CON JITTER
    // =================================================

    function programarReconexion() {

        if (detenido || temporizador !== null) return;

        reintentos++;

        const base = Math.min(
            30000,
            2000 * Math.pow(2, reintentos - 1)
        );

        const espera = Math.min(
            30000,
            base + Math.random() * 1000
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

    // =================================================
    // CERRAR CONEXION
    // =================================================

    function desconectar() {

        detenido = true;

        clearTimeout(temporizador);
        temporizador = null;

        detenerVigilancia();

        const anterior = socket;
        socket = null;

        anterior?.close();
    }

    conectar();

    return {

        desconectar,

        conectado() {
            return socket?.readyState === WebSocket.OPEN;
        }
    };
}
