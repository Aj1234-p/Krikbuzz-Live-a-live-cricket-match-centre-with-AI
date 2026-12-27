// One shared event bus. The simulator publishes events; the WebSocket hub, the commentary queue
// and the prediction scorer each subscribe separately, so none of them knows about the others.
const { EventEmitter } = require('events');
const bus = new EventEmitter();
bus.setMaxListeners(20);
module.exports = bus;
