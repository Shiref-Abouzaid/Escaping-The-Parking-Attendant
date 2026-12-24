import Phaser from 'phaser'

/**
 * Single shared emitter the Phaser scene and the React overlay talk through.
 * Decouples the two sides completely: neither needs a reference to the
 * other, so there is no startup race to get right.
 */
export const EventBus = new Phaser.Events.EventEmitter()
