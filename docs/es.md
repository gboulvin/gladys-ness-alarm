# Ness Alarm

Centrales Ness D8x/D16x: armado, zonas, disparadores, pánico

La integración se comunica con la central **en local**, mediante su protocolo ASCII sobre un socket TCP. Nada pasa por la nube.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Ness Alarm** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Antes de configurar

La central debe ser accesible por la red: módulo IP232 o un puente serie-IP (ser2net, servidor serie...). Active la salida ASCII de la central (opción de envío de eventos) para que informe de los eventos de zonas y de armado. El cableado se describe en la [documentación de Home Assistant](https://www.home-assistant.io/integrations/ness_alarm/).

## Configuración

| Campo                   | Significado                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------ |
| Dirección de la central | Dirección IP o nombre de host del módulo                                                               |
| Puerto TCP              | Puerto del módulo (4999 por defecto)                                                                   |
| Código de usuario       | 4 a 6 dígitos, para armar, desarmar y enviar un pánico. Vacío: solo lectura                            |
| Número de zonas         | Zonas creadas como dispositivos (1 a 32, 8 por defecto)                                                |
| Zonas de movimiento     | Números de zona con detector de movimiento, p. ej. `3, 4`. Las demás son contactos de puerta o ventana |

Guarde y use **Probar la conexión**. El código se guarda como secreto y nunca se registra en los logs.

## Uso

- Dispositivo **Central de alarma**: interruptores _Armada (ausente)_ y _Armada (en casa)_ (encender arma, apagar desarma) e indicador _Alarma activada_ de solo lectura.
- Dispositivos **Zona n**: un sensor binario por zona, abierta/cerrada (o movimiento/reposo).
- La central solo informa de los cambios de armado cuando ocurren: el estado se conoce tras el primer cambio posterior al arranque. El estado de las zonas se lee al establecer el enlace.

## Escenas y paneles

Disparadores:

- **Alarma activada**: una alarma en una zona (filtro por zona; variable `zone`).
- **Armado modificado**: cambió el estado de armado (filtro por nuevo estado; variables `mode`, `previous_mode`).
- **Conexión con la central modificada**: el enlace se perdió o se restableció (variable `status`).

Acciones:

- **Armar o desarmar la alarma**: ausente, en casa o desarmar (salida `sent`).
- **Enviar un pánico**: activa la alarma de pánico (salida `sent`).
- **Actualizar las zonas**: pide a la central el estado de las zonas (salidas `sent`, `connected`).

Widget **Alarma**: conexión, armado, alarma y zonas abiertas, con los botones _Armar (ausente)_, _Armar (en casa)_, _Desarmar_ y _Pánico_.

## Límites

El decodificador sigue el protocolo ASCII público de Ness, pero se escribió sin una central para probarlo: comunique cualquier diferencia con la suya.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-ness-alarm/issues).
