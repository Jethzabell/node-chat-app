const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const { io: connect } = require('socket.io-client');
const { createChatServer } = require('./server');

test('serves the chat entry and scopes messages to one room', { timeout: 8000 }, async (t) => {
  const { server, io } = createChatServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const sockets = [];
  t.after(async () => {
    sockets.forEach((socket) => socket.disconnect());
    await io.close();
  });
  assert.match(await (await fetch(origin)).text(), /Join a Chat/);
  assert.match(await (await fetch(origin + '/chat.html')).text(), /socket\.io\/socket\.io\.js/);
  const open = async () => {
    const socket = connect(origin, { transports: ['websocket'] });
    sockets.push(socket);
    await once(socket, 'connect');
    return socket;
  };
  const [a, b, outside] = await Promise.all([open(), open(), open()]);
  assert.match(await a.timeout(1000).emitWithAck('join', null), /Enter a name/);
  for (const [socket, name, room] of [[a,'A','demo'],[b,'B','demo'],[outside,'C','other']]) {
    assert.equal(await socket.timeout(1000).emitWithAck('join', {name, room}), undefined);
  }
  const receivedOutside = [];
  outside.on('newMessage', (message) => receivedOutside.push(message.text));
  assert.match(await a.timeout(1000).emitWithAck('createMessage', null), /enter a message/);
  const incoming = once(b, 'newMessage');
  await a.timeout(1000).emitWithAck('createMessage', {text:'  hello  '});
  const [message] = await incoming;
  assert.deepEqual([message.from, message.text], ['A','hello']);
  await outside.timeout(1000).emitWithAck('createMessage', {text:'barrier'});
  assert.deepEqual(receivedOutside, ['barrier']);
  const locations = [];
  b.on('newLocationMessage', (position) => locations.push(position.url));
  a.emit('createLocationMessage', { latitude: 91, longitude: 0 });
  a.emit('createLocationMessage', { latitude: 35.9, longitude: -78.9 });
  const leave = once(b, 'updateUserList');
  await once(b, 'newLocationMessage');
  assert.deepEqual(locations, ['https://www.google.com/maps?q=35.9,-78.9']);
  a.disconnect();
  assert.deepEqual((await leave)[0], ['B']);
});
