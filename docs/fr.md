# Ness Alarm

Centrales d'alarme Ness D8x/D16x : armement, zones, déclencheurs, panique

L'intégration dialogue avec la centrale **en local**, avec le protocole ASCII de la centrale sur un socket TCP. Rien ne passe par le cloud.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Ness Alarm** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Avant de configurer

La centrale doit être joignable sur le réseau : module IP232, ou pont série-IP (ser2net, serveur série...). Activez la sortie ASCII de la centrale (option d'envoi des événements) pour qu'elle signale les événements de zones et d'armement. Le câblage est décrit dans la [documentation Home Assistant](https://www.home-assistant.io/integrations/ness_alarm/).

## Configuration

| Champ                  | Rôle                                                                                                                  |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Adresse de la centrale | Adresse IP ou nom d'hôte du module                                                                                    |
| Port TCP               | Port du module (4999 par défaut)                                                                                      |
| Code utilisateur       | 4 à 6 chiffres, pour armer, désarmer et lancer une panique. Vide : lecture seule                                      |
| Nombre de zones        | Zones créées comme appareils (1 à 32, 8 par défaut)                                                                   |
| Zones de mouvement     | Numéros des zones munies d'un détecteur de mouvement, ex. `3, 4`. Les autres sont des contacts de porte ou de fenêtre |

Enregistrez, puis utilisez **Tester la connexion**. Le code est conservé comme secret et n'est jamais journalisé.

## Utilisation

- Appareil **Centrale d'alarme** : interrupteurs _Armée (absent)_ et _Armée (présent)_ (activer arme, désactiver désarme) et indicateur _Alarme déclenchée_ en lecture seule.
- Appareils **Zone n** : un capteur binaire par zone, ouvert/fermé (ou mouvement/repos).
- La centrale ne signale les changements d'armement qu'au moment où ils se produisent : l'état d'armement est connu après le premier changement qui suit le démarrage. L'état des zones est lu à l'établissement de la liaison.

## Scènes et tableaux de bord

Déclencheurs :

- **Alarme déclenchée** : une alarme sur une zone (filtre par zone ; variable `zone`).
- **Armement modifié** : l'état d'armement a changé (filtre par nouvel état ; variables `mode`, `previous_mode`).
- **Connexion à la centrale modifiée** : la liaison est perdue ou rétablie (variable `status`).

Actions :

- **Armer ou désarmer l'alarme** : absent, présent ou désarmer (sortie `sent`).
- **Lancer une panique** : déclenche l'alarme panique (sortie `sent`).
- **Rafraîchir les zones** : demande l'état des zones à la centrale (sorties `sent`, `connected`).

Widget **Alarme** : connexion, armement, alarme et zones ouvertes, avec les boutons _Armer (absent)_, _Armer (présent)_, _Désarmer_ et _Panique_.

## Limites

Le décodeur suit le protocole ASCII public de Ness mais a été écrit sans centrale pour le tester : signalez tout écart avec votre centrale.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-ness-alarm/issues).
