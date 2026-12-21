'use strict';

const socket = io();
const params = new URLSearchParams(location.search);
const form = document.querySelector('#message-form');
const input = form.elements.message;
const send = form.querySelector('button');
const locationButton = document.querySelector('#send-location');
const messages = document.querySelector('#messages');
const status = document.querySelector('#status');
let joined = false;

function enable(ready) {
  joined = ready;
  send.disabled = !ready;
  locationButton.disabled = !ready;
}

socket.on('connect', () => {
  socket.timeout(5000).emit('join', { name: params.get('name'), room: params.get('room') }, (timeout, error) => {
    enable(!timeout && !error && socket.connected);
    status.textContent = timeout ? 'Joining timed out. Reload to retry.' : error || 'Connected';
  });
});

socket.on('disconnect', () => {
  enable(false);
  status.textContent = 'Disconnected. Reconnecting…';
});

socket.on('updateUserList', (users) => {
  const list = document.createElement('ol');
  for (const name of users) {
    const item = document.createElement('li');
    item.textContent = name;
    list.append(item);
  }
  document.querySelector('#users').replaceChildren(list);
});

function appendMessage(message, isLocation) {
  const atBottom = messages.scrollHeight - messages.clientHeight - messages.scrollTop < 48;
  const item = document.createElement('li');
  item.className = 'message';
  const title = document.createElement('div');
  title.className = 'message__title';
  const who = document.createElement('h4');
  who.textContent = message.from;
  const when = document.createElement('span');
  when.textContent = new Date(message.createdAt).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
  title.append(who, when);
  const body = document.createElement('p');
  if (isLocation) {
    const link = document.createElement('a');
    const url = new URL(message.url);
    if (url.origin !== 'https://www.google.com' || url.pathname !== '/maps') return;
    link.href = url.href;
    link.rel = 'noopener noreferrer';
    link.target = '_blank';
    link.textContent = 'Open shared location';
    body.append(link);
  } else {
    body.textContent = message.text;
  }
  item.append(title, body);
  messages.append(item);
  if (atBottom) messages.scrollTop = messages.scrollHeight;
}

socket.on('roomHistory', (entries) => {
  messages.replaceChildren();
  for (const { event, payload } of entries) {
    if (event === 'newMessage') appendMessage(payload, false);
  }
  messages.scrollTop = messages.scrollHeight;
});

socket.on('newMessage', (message) => appendMessage(message, false));
socket.on('newLocationMessage', (message) => appendMessage(message, true));

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const draft = input.value;
  if (!joined || !draft.trim()) return;
  socket.timeout(5000).emit('createMessage', { text: draft }, (timeout, error) => {
    if (timeout || error) {
      status.textContent = error || 'The message was not confirmed.';
      return;
    }
    if (input.value === draft) input.value = '';
  });
});

locationButton.addEventListener('click', () => {
  if (!joined) return;
  if (!navigator.geolocation) {
    status.textContent = 'Location is unavailable in this browser.';
    return;
  }
  locationButton.disabled = true;
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    locationButton.disabled = !joined;
    if (joined) socket.emit('createLocationMessage', { latitude: coords.latitude, longitude: coords.longitude });
  }, () => {
    locationButton.disabled = !joined;
    status.textContent = 'Unable to share your location.';
  }, { timeout: 10000 });
});
