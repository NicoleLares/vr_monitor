# NEXUS VR - Monitor Remoto

## Practica 3.3 - Monitoreo remoto de entornos virtuales

Dashboard desarrollado para visualizar los resultados
generados dentro del aula virtual NEXUS VR.

La informacion se obtiene desde una base de datos
MySQL alojada en AWS RDS y se actualiza en tiempo real.

## Caracteristicas

- Interfaz responsiva.
- Visualizacion de aciertos y errores.
- Porcentaje de precision.
- Tiempo global del intento.
- Progreso de clasificacion de 0 a 20 figuras.
- Progreso individual de los 4 contenedores.
- Historial de los ultimos 10 intentos.
- Consulta de eventos de clasificacion.
- Seguimiento automatico del intento mas reciente.
- Seleccion de intentos historicos.
- Indicadores de conectividad.
- Actualizaciones sin recargar la pagina.
- Reconexion automatica.
- Consultas REST como respaldo.

## Tecnologias utilizadas

- HTML5
- CSS3
- JavaScript
- FastAPI
- WebSockets
- AWS EC2
- AWS RDS MySQL
- Nginx
- Vercel
- GitHub Pages

## Comunicacion

Las consultas REST se realizan mediante el proxy
publicado en Vercel.

Las actualizaciones en tiempo real se reciben
directamente desde AWS EC2 mediante WSS.

Endpoint WebSocket:

    wss://nexus-vr-nicole.duckdns.org/ws/monitor

## Eventos recibidos

- snapshot
- intento_iniciado
- clasificacion_registrada
- intento_finalizado
- intento_cancelado
- heartbeat

El monitor utiliza secuencias de mensajes para
controlar el orden de las actualizaciones.

## Seguridad

- Comunicacion cifrada mediante HTTPS y WSS.
- Monitor de solo lectura.
- Origenes WebSocket autorizados.
- Sin credenciales de base de datos en el frontend.
- Sin necesidad de iniciar sesion.

## Ejecucion local

Clonar el repositorio y abrir index.html
mediante Live Server.

## Validaciones realizadas

- Conexion con la API REST.
- Consulta de resultados almacenados.
- Recepcion de snapshots.
- Inicio y cancelacion de intentos.
- Consulta historica.
- Reconexion automatica.
- Persistencia de resultados.
- Actualizacion sin recargar la pagina.

## Enlaces

- Monitor remoto:
  https://nicolelares.github.io/vr_monitor/

- Aula virtual:
  https://nicolelares.github.io/vr_aula/

- Documentacion Swagger:
  https://nexus-vr-nicole.duckdns.org/docs

## Proyecto academico

Practica 3.3 - Monitoreo remoto de entornos virtuales.

Desarrollo de soluciones en ambientes virtuales.

Ingenieria en Tecnologias de la Informacion
y Comunicaciones.

Tecnologico Nacional de Mexico - Campus Pachuca.
