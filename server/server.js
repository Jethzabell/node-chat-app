const path = require('node:path');
const http = require('node:http');
const express = require('express');
const { Server } = require('socket.io');
const { generateMessage, generateLocationMessage } = require('./utils/message');
const { Users } = require('./utils/users');

function clean(value, max) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= max ? trimmed : null;
}

function createChatServer() {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server, { maxHttpBufferSize: 16384 });
  const users = new Users();
  const history = new Map();
  const historyLimit = 50;
  function publish(room, event, payload) {
    const entries = history.get(room) || [];
    entries.push({ event, payload });
    if (entries.length > historyLimit) entries.shift();
    history.set(room, entries);
    io.to(room).emit(event, payload);
  }
  app.disable('x-powered-by');
  app.use(express.static(path.join(__dirname, '../public')));

  const update = (room) => io.to(room).emit('updateUserList', users.getUserList(room));

  io.on('connection', (socket) => {
    socket.on('join', async (params, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      const name = clean(params?.name, 40);
      const room = clean(params?.room, 60);
      if (!name || !room) return reply('Enter a name (1–40 chars) and room (1–60 chars).');
      if (users.getUser(socket.id) || socket.data.joining) return reply('You already joined a room.');
      socket.data.joining = true;
      const channel = 'room:' + room;
      await socket.join(channel);
      if (!socket.connected) return;
      users.addUser(socket.id, name, channel);
      socket.emit('roomHistory', history.get(channel) || []);
      update(channel);
      socket.emit('newMessage', generateMessage('Admin', 'Welcome to the chat app.'));
      socket.broadcast.to(channel).emit('newMessage', generateMessage('Admin', name + ' joined.'));
      reply();
    });

    socket.on('createMessage', (message, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      const user = users.getUser(socket.id);
      const body = clean(message?.text, 1000);
      if (!user || !body) return reply('Join a room and enter a message (1–1,000 chars).');
      publish(user.room, 'newMessage', generateMessage(user.name, body));
      reply();
    });

    socket.on('createLocationMessage', (coords) => {
      const user = users.getUser(socket.id);
      const { latitude, longitude } = coords || {};
      if (!user || !Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
        !Number.isFinite(longitude) || Math.abs(longitude) > 180) return;
      io.to(user.room).emit('newLocationMessage', generateLocationMessage(user.name, latitude, longitude));
    });

    socket.on('disconnect', () => {
      const user = users.removeUser(socket.id);
      if (!user) return;
      if (users.getUserList(user.room).length === 0) history.delete(user.room);
      update(user.room);
      io.to(user.room).emit('newMessage', generateMessage('Admin', user.name + ' left.'));
    });
  });
  return { server, io };
}

if (require.main === module) {
  const { server } = createChatServer();
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';
  server.listen(port, host, () => console.log('Chat listening on http://' + host + ':' + server.address().port));
}

module.exports = { createChatServer };
