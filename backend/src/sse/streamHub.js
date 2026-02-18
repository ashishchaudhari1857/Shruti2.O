import { EventEmitter } from 'events';

class StreamHub {
  constructor() {
    this.channels = new Map();
  }

  getEmitter(conversationId) {
    if (!this.channels.has(conversationId)) {
      this.channels.set(conversationId, new EventEmitter());
    }
    return this.channels.get(conversationId);
  }

  publish(conversationId, event) {
    this.getEmitter(conversationId).emit('chunk', event);
  }

  subscribe(conversationId, onEvent) {
    const emitter = this.getEmitter(conversationId);
    emitter.on('chunk', onEvent);
    return () => emitter.off('chunk', onEvent);
  }
}

export const streamHub = new StreamHub();
