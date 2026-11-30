
// =====================================================
// NEXUS VR - MONITOR REMOTO
// Archivo: js/monitor.js
// =====================================================

import {
    verificarConexion,
    obtenerIntentos,
    obtenerDashboard,
    obtenerEventos
} from './api.js';

import {
    conectarWebSocket
} from './websocket.js';

// =====================================================
// CONFIGURACION
// =====================================================

const $ = id => document.getElementById(id);

const CATEGORIAS = [
    { id: 2, nombre: 'CUBOS', clase: 'cube' },
    { id: 1, nombre: 'ESFERAS', clase: 'sphere' },
    { id: 3, nombre: 'PIRAMIDES', clase: 'pyramid' },
    { id: 4, nombre: 'PRISMAS', clase: 'prism' }
];

let intentoSeleccionado = null;
let actualizando = false;
let actualizacionPendiente = false;
let versionSeleccion = 0;

// =====================================================
// FUNCIONES AUXILIARES
// =====================================================

function texto(id, valor) {
    $(id).textContent = valor;
}

function numero(valor, defecto = 0) {

    if (valor === null || valor === undefined) {
        return defecto;
    }

    const n = Number(valor);

    return Number.isFinite(n) ? n : defecto;
}

function porcentaje(valor) {

    if (valor === null || valor === undefined) {
        return '—';
    }

    return `${numero(valor).toFixed(2)}%`;
}

function duracion(ms) {

    if (ms === null || ms === undefined) {
        return '—';
    }

    const segundos = Math.max(
        0,
        Math.floor(numero(ms) / 1000)
    );

    const horas = Math.floor(segundos / 3600);

    const minutos = Math.floor(
        (segundos % 3600) / 60
    );

    const restantes = segundos % 60;

    return [horas, minutos, restantes]
        .map(n => String(n).padStart(2, '0'))
        .join(':');
}

function fecha(valor) {

    if (!valor) return '—';

    // Mostrar fecha registrada por el servidor.
    // No asumir una zona horaria no especificada.
    return String(valor)
        .replace('T', ' ')
        .split('.')[0];
}

function normalizar(valor) {

    return String(valor ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toUpperCase();
}

function estado(id, clase, mensaje) {

    const elemento = $(id);

    elemento.className = `status ${clase}`;
    elemento.textContent = mensaje;
}

function aviso(mensaje, error = false) {

    $('notice').className = error
        ? 'notice error'
        : 'notice';

    texto('notice', mensaje);
}

function claseEstado(valor) {

    switch (valor) {

        case 'FINALIZADO':
            return 'success';

        case 'EN_PROGRESO':
            return 'online';

        case 'CANCELADO':
            return 'warning';

        default:
            return '';
    }
}

function agregarCelda(fila, valor, clase = '') {

    const celda = document.createElement('td');

    celda.textContent = valor ?? '—';

    if (clase) {
        celda.className = clase;
    }

    fila.appendChild(celda);

    return celda;
}

function tablaVacia(body, columnas, mensaje) {

    body.replaceChildren();

    const fila = document.createElement('tr');

    const celda = agregarCelda(
        fila,
        mensaje,
        'empty'
    );

    celda.colSpan = columnas;

    body.appendChild(fila);
}

// =====================================================
// SELECTOR DE INTENTOS
// =====================================================

function mostrarSelector(intentos) {

    const selector = $('attempt-select');

    selector.replaceChildren();

    if (!intentos.length) {

        const opcion = new Option(
            'Sin datos disponibles',
            ''
        );

        selector.add(opcion);

        intentoSeleccionado = null;
        return;
    }

    for (const intento of intentos) {

        const opcion = new Option(
            `Intento #${intento.id_intento} - ${intento.estado}`,
            String(intento.id_intento)
        );

        selector.add(opcion);
    }

    const existe = intentos.some(
        i => Number(i.id_intento) === intentoSeleccionado
    );

    if (
        $('follow-latest').checked ||
        !existe
    ) {

        intentoSeleccionado = Number(
            intentos[0].id_intento
        );
    }

    selector.value = String(intentoSeleccionado);
}

// =====================================================
// HISTORIAL DE INTENTOS
// =====================================================

function mostrarIntentos(intentos) {

    const body = $('attempts-body');

    body.replaceChildren();

    if (!intentos.length) {

        tablaVacia(
            body,
            7,
            'No hay intentos registrados.'
        );

        return;
    }

    for (const intento of intentos) {

        const fila = document.createElement('tr');

        agregarCelda(
            fila,
            `#${intento.id_intento}`
        );

        const celdaEstado = agregarCelda(fila, '');

        const etiqueta = document.createElement('span');

        etiqueta.className =
            `status ${claseEstado(intento.estado)}`;

        etiqueta.textContent = intento.estado;

        celdaEstado.appendChild(etiqueta);

        agregarCelda(
            fila,
            intento.aciertos,
            'result-success'
        );

        agregarCelda(
            fila,
            intento.errores,
            'result-error'
        );

        agregarCelda(
            fila,
            porcentaje(intento.precision_porcentaje)
        );

        agregarCelda(
            fila,
            porcentaje(intento.porcentaje_avance)
        );

        agregarCelda(
            fila,
            duracion(intento.tiempo_transcurrido_ms)
        );

        body.appendChild(fila);
    }
}

// =====================================================
// INDICADORES PRINCIPALES
// =====================================================

function mostrarResumen(resumen) {

    const aciertos = numero(resumen.aciertos);
    const errores = numero(resumen.errores);
    const total = numero(resumen.total_objetos, 20);

    texto(
        'attempt-id',
        `Intento #${resumen.id_intento ?? intentoSeleccionado}`
    );

    estado(
        'attempt-status',
        claseEstado(resumen.estado),
        resumen.estado ?? 'Sin datos'
    );

    texto('hits', `${aciertos}/${total}`);
    texto('errors', errores);

    texto(
        'accuracy',
        porcentaje(resumen.precision_porcentaje)
    );

    texto(
        'progress',
        porcentaje(resumen.porcentaje_avance)
    );

    texto(
        'elapsed',
        duracion(resumen.tiempo_transcurrido_ms)
    );

    texto(
        'progress-label',
        `${aciertos} / ${total}`
    );

    $('global-progress').max = Math.max(1, total);

    $('global-progress').value = Math.min(
        aciertos,
        total
    );
}

// =====================================================
// PROGRESO POR CONTENEDOR
// =====================================================

function mostrarContenedores(contenedores) {

    for (const categoria of CATEGORIAS) {

        const tarjeta = document.querySelector(
            `.container-card.${categoria.clase}`
        );

        const datos = contenedores.find(c => {

            const id = Number(c.id_contenedor);

            const nombre = normalizar(
                c.contenedor ??
                c.nombre_contenedor ??
                c.nombre
            );

            return (
                id === categoria.id ||
                nombre.startsWith(categoria.nombre)
            );
        });

        const indicador = tarjeta.querySelector('strong');
        const barra = tarjeta.querySelector('progress');
        const detalle = tarjeta.querySelector('small');

        if (!datos) {

            indicador.textContent = '— / 5';
            barra.value = 0;

            detalle.textContent = 'Sin datos del contenedor';

            tarjeta.classList.remove('complete');

            continue;
        }

        const aciertos = numero(datos.aciertos);
        const errores = numero(datos.errores);

        const total = numero(
            datos.total_objetos ?? datos.total_esperado,
            5
        );

        const pendientes = numero(
            datos.pendientes,
            Math.max(0, total - aciertos)
        );

        indicador.textContent =
            `${aciertos} / ${total}`;

        barra.max = Math.max(1, total);

        barra.value = Math.min(
            aciertos,
            total
        );

        const completo =
            datos.estado === 'COMPLETO' ||
            aciertos >= total;

        tarjeta.classList.toggle(
            'complete',
            completo
        );

        detalle.textContent = completo
            ? `Completado · ${errores} errores`
            : `${pendientes} pendientes · ${errores} errores`;
    }
}

// =====================================================
// HISTORIAL DE CLASIFICACIONES
// =====================================================

function mostrarEventos(eventos) {

    const body = $('events-body');

    body.replaceChildren();

    texto(
        'event-count',
        `${eventos.length} eventos`
    );

    if (!eventos.length) {

        tablaVacia(
            body,
            5,
            'Todavia no hay clasificaciones registradas.'
        );

        return;
    }

    const ordenados = [...eventos].sort(
        (a, b) =>
            numero(b.id_evento) - numero(a.id_evento)
    );

    for (const evento of ordenados) {

        const fila = document.createElement('tr');

        agregarCelda(
            fila,
            `#${evento.id_evento}`
        );

        agregarCelda(
            fila,
            evento.codigo
        );

        agregarCelda(
            fila,
            evento.contenedor
        );

        const correcto =
            evento.es_correcto === true ||
            evento.es_correcto === 1 ||
            evento.es_correcto === '1';

        agregarCelda(
            fila,
            evento.resultado ??
                (correcto ? 'ACIERTO' : 'ERROR'),
            correcto
                ? 'result-success'
                : 'result-error'
        );

        agregarCelda(
            fila,
            fecha(evento.fecha_hora)
        );

        body.appendChild(fila);
    }
}

// =====================================================
// RESTABLECER INDICADORES
// =====================================================

function limpiarDashboard() {

    texto('attempt-id', 'Intento #—');

    estado(
        'attempt-status',
        '',
        'Sin datos'
    );

    for (const id of [
        'hits',
        'errors',
        'accuracy',
        'progress',
        'elapsed'
    ]) {
        texto(id, '—');
    }

    texto('progress-label', '— / 20');

    $('global-progress').value = 0;

    mostrarContenedores([]);
    mostrarEventos([]);
}

// =====================================================
// CONSULTAR AWS Y ACTUALIZAR DASHBOARD
// =====================================================

let snapshotPendiente = null;
let revisionSnapshot = 0;

async function consultarDatos(snapshot = null) {

    const version = versionSeleccion;
    const revision = revisionSnapshot;

    if (!snapshot) {

    const health = await verificarConexion();

    if (
        health.status !== 'ok' ||
        health.database !== 'connected'
    ) {

        throw new Error(
            'Base de datos no disponible.'
        );
    }

    estado(
        'api-status',
        'online',
        'API: Conectada'
    );

    }

    const respuesta = snapshot
        ? { intentos: snapshot.ultimos_intentos }
        : await obtenerIntentos();

    if (!Array.isArray(respuesta.intentos)) {
        throw new Error('Lista de intentos invalida');
    }

    const intentos = [...respuesta.intentos].sort(
        (a, b) =>
            numero(b.id_intento) - numero(a.id_intento)
    ).slice(0, 10);

    if (
        version !== versionSeleccion ||
        revision !== revisionSnapshot
    ) {
        actualizacionPendiente = true;
        return;
    }

    mostrarSelector(intentos);
    mostrarIntentos(intentos);

    if (intentoSeleccionado === null) {

        limpiarDashboard();

        aviso('No existen intentos registrados.');

        texto(
            'last-update',
            new Date().toLocaleString('es-MX')
        );

        return;
    }

    const idConsultado = intentoSeleccionado;

    const resumenSnapshot = Array.isArray(snapshot?.resumen)
        ? snapshot.resumen[0]
        : snapshot?.resumen;

    const usarSnapshot =
        resumenSnapshot &&
        Number(resumenSnapshot.id_intento) ===
        Number(idConsultado);

    const [dashboard, historial] = await Promise.all([

        usarSnapshot
            ? Promise.resolve(snapshot)
            : obtenerDashboard(idConsultado),

        obtenerEventos(idConsultado)
    ]);

    // Evitar mostrar datos de un intento anterior
    // si el usuario cambia la seleccion.
    if (
        version !== versionSeleccion ||
        revision !== revisionSnapshot ||
        idConsultado !== intentoSeleccionado
    ) {
        actualizacionPendiente = true;
        return;
    }

    const resumen = Array.isArray(dashboard.resumen)
        ? dashboard.resumen[0]
        : dashboard.resumen;

    if (!resumen || typeof resumen !== 'object') {

        throw new Error(
            'Resumen no disponible.'
        );
    }

    if (
        !Array.isArray(dashboard.contenedores) ||
        !Array.isArray(historial.eventos)
    ) {
        throw new Error(
            'Respuesta del dashboard incompleta.'
        );
    }

    mostrarResumen(resumen);

    mostrarContenedores(dashboard.contenedores);

    mostrarEventos(historial.eventos);

    texto(
        'last-update',
        new Date().toLocaleString('es-MX')
    );

    aviso(
        `Mostrando datos confirmados del intento #${idConsultado}.`
    );

    console.log(
        usarSnapshot
            ? '[MONITOR] Snapshot aplicado:'
            : '[MONITOR] Datos REST actualizados:',
        idConsultado
    );
}

// =====================================================
// CONTROL DE ACTUALIZACIONES
// =====================================================

async function actualizar() {

    actualizacionPendiente = true;

    if (actualizando) return;

    actualizando = true;

    $('refresh-btn').disabled = true;

    try {

        while (actualizacionPendiente) {

            actualizacionPendiente = false;

            try {

                const snapshot = snapshotPendiente;

                snapshotPendiente = null;

                await consultarDatos(snapshot);

            } catch (error) {

                console.error('[MONITOR]', error);

                estado(
                    'api-status',
                    'offline',
                    'API: Error de consulta'
                );

                aviso(
                    'No se pudo actualizar. Se conservan los ultimos datos disponibles.',
                    true
                );
            }
        }

    } finally {

        actualizando = false;

        $('refresh-btn').disabled = false;
    }
}

// =====================================================
// CONTROLES DE LA INTERFAZ
// =====================================================

$('refresh-btn').addEventListener(
    'click',
    actualizar
);

$('attempt-select').addEventListener(
    'change',
    event => {

        $('follow-latest').checked = false;

        intentoSeleccionado =
            Number(event.target.value) || null;

        versionSeleccion++;

        aviso('Consultando intento seleccionado...');

        actualizar();
    }
);

$('follow-latest').addEventListener(
    'change',
    () => {

        versionSeleccion++;
        actualizar();
    }
);

// =====================================================
// WEBSOCKET EN TIEMPO REAL
// =====================================================

const conexionWS = conectarWebSocket({

    onStatus(clase, mensaje) {

        estado(
            'ws-status',
            clase,
            mensaje
        );
    },

    onSnapshot(snapshot) {

        revisionSnapshot++;

        snapshotPendiente = snapshot;

        actualizar();
    }
});

// =====================================================
// ACTUALIZACION PERIODICA DE RESPALDO
// =====================================================

// Si falla WebSocket, el monitor seguira intentando
// recuperar informacion mediante la API REST.

const intervalo = setInterval(() => {
    actualizar();
}, 10000);

// Recuperar datos al volver a tener Internet.

window.addEventListener('online', actualizar);

// =====================================================
// CERRAR RECURSOS
// =====================================================

window.addEventListener('beforeunload', () => {

    clearInterval(intervalo);

    conexionWS.desconectar();
});

// =====================================================
// INICIAR MONITOR
// =====================================================

actualizar();
