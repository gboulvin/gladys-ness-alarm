# Ness Alarm

Ness D8x/D16x alarm panels: arming, zones, triggers, panic

The integration talks to the panel **locally**, over the panel's ASCII protocol on a TCP socket. Nothing goes through the cloud.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Ness Alarm** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Before you configure

The panel must be reachable over the network: an IP232 module, or a serial-to-IP bridge (ser2net, a serial server...). Enable the panel's ASCII output (the "send events" option) so that it reports zone and arming events. See the [Home Assistant documentation](https://www.home-assistant.io/integrations/ness_alarm/) for the wiring.

## Configuration

| Field           | Meaning                                                                                         |
| --------------- | ----------------------------------------------------------------------------------------------- |
| Panel address   | IP address or host name of the module                                                           |
| TCP port        | Port of the module (4999 by default)                                                            |
| User code       | 4 to 6 digits, used to arm, disarm and send a panic. Empty: read-only                           |
| Number of zones | Zones created as devices (1 to 32, 8 by default)                                                |
| Motion zones    | Zone numbers fitted with a motion detector, e.g. `3, 4`. The others are door or window contacts |

Save, then use **Test the connection**. The user code is stored as a secret and never logged.

## Usage

- **Alarm panel** device: _Armed (away)_ and _Armed (home)_ switches (on arms, off disarms) and a read-only _Alarm triggered_ indicator.
- **Zone n** devices: one binary sensor per zone, open/closed (or motion/no motion).
- The panel only reports arming changes as they happen: the arming state is known after the first change following the start of the integration. Zone states are read when the link is established.

## Scenes and dashboards

Triggers:

- **Alarm triggered**: an alarm on a zone (filter by zone; variable `zone`).
- **Arming changed**: the arming state changed (filter by new state; variables `mode`, `previous_mode`).
- **Panel connection changed**: the link to the panel was lost or restored (variable `status`).

Actions:

- **Arm or disarm the alarm**: away, home or disarm (output `sent`).
- **Send a panic**: triggers the panic alarm (output `sent`).
- **Refresh the zones**: asks the panel for the zone states (outputs `sent`, `connected`).

Widget **Alarm**: panel connection, arming state, alarm and open zones, with _Arm (away)_, _Arm (home)_, _Disarm_ and _Panic_ buttons.

## Limits

The protocol decoder follows the public Ness ASCII protocol but was written without a panel to test against: please report anything that does not match your panel.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-ness-alarm/issues).
