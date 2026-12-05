// Manifest `actions`: the buttons of the Configuration screen.

import { MODE } from './ness/panel.js';

export const ACTIONS = {
  async test_connection(gladys, { controller }) {
    if (!controller.connected) {
      return {
        en: 'The alarm panel is not reachable: check the address and the port.',
        fr: "La centrale d'alarme est injoignable : vérifiez l'adresse et le port.",
        de: 'Die Alarmzentrale ist nicht erreichbar: Adresse und Port prüfen.',
        es: 'La central de alarma no está accesible: compruebe la dirección y el puerto.',
      };
    }
    await controller.refresh();
    const known = controller.state?.mode !== MODE.UNKNOWN;
    return {
      en: `Connected to the alarm panel${known ? '' : ' (arming state known at the next change)'}.`,
      fr: `Connecté à la centrale d'alarme${known ? '' : " (état d'armement connu au prochain changement)"}.`,
      de: `Mit der Alarmzentrale verbunden${known ? '' : ' (Scharfschaltstatus beim nächsten Wechsel bekannt)'}.`,
      es: `Conectado a la central de alarma${known ? '' : ' (estado de armado conocido en el próximo cambio)'}.`,
    };
  },
};
