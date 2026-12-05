// -----------------------------------------------------------------------------
// Scene actions, keyed like the manifest `scene_actions`. Each one resolves the
// declared scalar `outputs`. A refused command (no code, panel unreachable)
// is reported through `sent: false` instead of throwing: a scene action is
// never a condition, the scene author gates on the output.
//
// Triggers are fired by the controller (src/controller.js). A received action
// never fires an event itself: the panel's own answer does, so no loop.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

async function attempt(run) {
  try {
    await run();
    return { sent: true };
  } catch (err) {
    logger.warn(`Scene action failed: ${err.message}`);
    return { sent: false };
  }
}

export const SCENE_ACTIONS = {
  async set_arming(gladys, { fields, controller }) {
    logger.info(`Scene action set_arming <- ${fields.mode}`);
    return attempt(() => controller.setArming(fields.mode));
  },
  async panic(gladys, { controller }) {
    logger.info('Scene action panic');
    return attempt(() => controller.panic());
  },
  async refresh_status(gladys, { controller }) {
    const result = await attempt(() => controller.refresh());
    return { sent: result.sent, connected: controller.connected };
  },
};
