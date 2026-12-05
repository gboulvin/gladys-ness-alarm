# Ness Alarm

Ness D8x/D16x Alarmzentralen: Scharfschalten, Zonen, Auslöser, Panik

Die Integration spricht **lokal** mit der Zentrale, über deren ASCII-Protokoll auf einem TCP-Socket. Nichts läuft über die Cloud.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Ness Alarm** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Vor der Konfiguration

Die Zentrale muss im Netzwerk erreichbar sein: IP232-Modul oder eine Seriell-zu-IP-Brücke (ser2net, Seriell-Server ...). Aktivieren Sie die ASCII-Ausgabe der Zentrale (Option zum Senden von Ereignissen), damit sie Zonen- und Scharfschaltereignisse meldet. Die Verkabelung beschreibt die [Home-Assistant-Dokumentation](https://www.home-assistant.io/integrations/ness_alarm/).

## Konfiguration

| Feld                 | Bedeutung                                                                                   |
| -------------------- | ------------------------------------------------------------------------------------------- |
| Adresse der Zentrale | IP-Adresse oder Hostname des Moduls                                                         |
| TCP-Port             | Port des Moduls (standardmäßig 4999)                                                        |
| Benutzercode         | 4 bis 6 Ziffern zum Scharf-/Unscharfschalten und für Panik. Leer: nur Lesezugriff           |
| Anzahl der Zonen     | Als Geräte angelegte Zonen (1 bis 32, standardmäßig 8)                                      |
| Bewegungszonen       | Zonennummern mit Bewegungsmelder, z. B. `3, 4`. Alle anderen sind Tür- oder Fensterkontakte |

Speichern Sie und nutzen Sie dann **Verbindung testen**. Der Code wird als Geheimnis gespeichert und nie protokolliert.

## Verwendung

- Gerät **Alarmzentrale**: Schalter _Scharf (abwesend)_ und _Scharf (zuhause)_ (Ein schaltet scharf, Aus unscharf) und die schreibgeschützte Anzeige _Alarm ausgelöst_.
- Geräte **Zone n**: ein Binärsensor pro Zone, offen/geschlossen (oder Bewegung/keine Bewegung).
- Die Zentrale meldet Änderungen der Scharfschaltung nur, wenn sie passieren: Der Status ist nach der ersten Änderung nach dem Start bekannt. Die Zonenstatus werden beim Verbindungsaufbau gelesen.

## Szenen und Dashboards

Auslöser:

- **Alarm ausgelöst**: ein Alarm in einer Zone (Filter nach Zone; Variable `zone`).
- **Scharfschaltung geändert**: der Status hat sich geändert (Filter nach neuem Status; Variablen `mode`, `previous_mode`).
- **Verbindung zur Zentrale geändert**: die Verbindung wurde unterbrochen oder wiederhergestellt (Variable `status`).

Aktionen:

- **Alarm scharf- oder unscharfschalten**: abwesend, zuhause oder unscharf (Ausgabe `sent`).
- **Panik auslösen**: löst den Panikalarm aus (Ausgabe `sent`).
- **Zonen aktualisieren**: fragt die Zonenstatus ab (Ausgaben `sent`, `connected`).

Widget **Alarm**: Verbindung, Scharfschaltung, Alarm und offene Zonen, mit den Tasten _Scharf (abwesend)_, _Scharf (zuhause)_, _Unscharf schalten_ und _Panik_.

## Grenzen

Der Decoder folgt dem öffentlichen ASCII-Protokoll von Ness, wurde aber ohne Zentrale zum Testen geschrieben: Bitte melden Sie Abweichungen.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-ness-alarm/issues).
