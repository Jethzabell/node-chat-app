# node-chat-app

A small real-time chat demo for learning Socket.IO. Open two browser tabs, enter the same room name, and send a message to see it arrive in both tabs. A different room receives a separate conversation.

## Run locally

Requires Node.js 22 or newer.

    npm ci
    npm start

Open http://localhost:3000. The server binds to the local machine by default. Set PORT to choose a different port. Optional location sharing asks for browser permission and sends a Maps link to the current room.

    npm test

This is a learning demo, not private messaging: there are no accounts, room names are not passwords, and chat data is not persisted. Up to 50 text messages are replayed to new members while the room is occupied; history is cleared when the last member leaves. Shared locations are live-only and are not replayed. Do not expose it directly to the public internet.
