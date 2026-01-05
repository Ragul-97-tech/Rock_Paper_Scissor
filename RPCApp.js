const express = require("express");
const path = require("path");
const http = require("http");
const {Server} = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname,"public")));

app.get("/", (req,res) => {
    res.sendFile(path.join(__dirname,"/public/RockPaperScissor.html"));
});

const gameRooms = new Map();

const rules = {
    rock: ["scissors", "lizard"],
    paper: ["rock", "spock"],
    scissors: ["paper", "lizard"],
    lizard: ["spock", "paper"],
    spock: ["scissors", "rock"]
};

server.listen(3001, () => {
    console.log("Server running on port 3001");
});

io.on("connection", socket => {
    console.log(`User connected: ${socket.id}`);

    socket.on("leave-room",(room) => {
        socket.leave(room);
        socket.emit("chat-msg-ack",`Left room ${room}`);
        console.log(`Socket ${socket.id} left room ${room}`);

        if (gameRooms.has(room)) {
            gameRooms.delete(room);
        }
    });

    socket.on("joinWaitingRoom", (data) => {
        const {roomName, playerName, targetScore} = data;
        const room = io.sockets.adapter.rooms.get(roomName);
        const numClients = room ? room.size : 0;
        if (numClients === 0) {
            socket.join(roomName);

            gameRooms.set(roomName, {
                players: [
                    { id: socket.id, name: playerName, score: 0, choice: null },
                ],
                targetScore: targetScore || 5,
                currentRound: 0,
                replayRequests: new Set()
            });
            console.log(`Room ${roomName} created. User ${socket.id} (${playerName}) joined. Waiting for another player...`);

            socket.emit("waitingForPlayer", {
                roomName,
                players: [playerName],
                isPlayer1: true,
            });
        } else if (numClients === 1) {
            socket.join(roomName);

            const roomData = gameRooms.get(roomName);
            roomData.players.push({
                id: socket.id,
                name: playerName,
                score: 0,
                choice: null
            });

            io.to(roomName).emit("startGame", {
                targetScore: roomData.targetScore,
                players: roomData.players.map(player => player.name)
            });
        } else {
            console.log(`Room ${roomName} is full (2 players).`);
            socket.emit("roomFull", roomName);
        }
    })

    socket.on("player-move",(data) => {
        const { room, choice, playerName } = data;

        if (!gameRooms.has(room)) {
            socket.emit("game-error", "Room not found");
            return;
        }

        const roomData = gameRooms.get(room);
        const player = roomData.players.find((player) => player.id === socket.id);

        if (!player) {
            socket.emit("game-error", "Player not found in room ");
            return;
        }

        player.choice = choice;
        console.log(`${playerName} chose ${choice} in room ${room}`);

        socket.emit("waitingForOpponent", { yourChoice: choice });

        if (roomData.players[0].choice && roomData.players[1].choice) {
            const player1 = roomData.players[0];
            const player2 = roomData.players[1];

            let message;

            if (player1.choice === player2.choice) {
                message = `It's a tie! Both chose ${player1.choice}`;
            } else if (rules[player1.choice].includes(player2.choice)) {
                player1.score++;
                message = `${player1.name} wins! ${player1.choice} beats ${player2.choice}`;
            } else {
                player2.score++;
                message = `${player2.name} wins! ${player2.choice} beats ${player1.choice}`;
            }

            roomData.currentRound++;
            let gameOver = false;
            let winner = "";

            if (player1.score >= roomData.targetScore) {
                gameOver = true;
                winner = `${player1.name} Wins the Game!`;
            } else if (player2.score >= roomData.targetScore) {
                gameOver = true;
                winner = `${player2.name} Wins the Game!`;
            }

            io.to(room).emit("roundResult", {
                player1Name: player1.name,
                player2Name: player2.name,
                player1Choice: player1.choice,
                player2Choice: player2.choice,
                player1Score: player1.score,
                player2Score: player2.score,
                winner,
                message,
                gameOver
            });

            player1.choice = null;
            player2.choice = null;

            console.log(`Round ${roomData.currentRound} in room ${room}: ${message}`);
        }
    });

    socket.on("disconnect", () => {
        console.log("User disconnected: " + socket.id);

        gameRooms.forEach((roomData, roomName) => {
            const playerIndex = roomData.players.findIndex(player => player.id === socket.id);
            if (playerIndex !== -1) {
                console.log(`Removing player from room ${roomName}`);
                gameRooms.delete(roomName);

                io.to(roomName).emit("playerDisconnected", {
                    message: "Your Opponent was disconnected."
                });
            }
        });
    });

    socket.on("requestReplay", (roomName) => {
        if (!gameRooms.has(roomName)) return;

        const roomData = gameRooms.get(roomName);
        roomData.replayRequests.add(socket.id);

        socket.to(roomName).emit("opponentWantsReplay");

        if (roomData.replayRequests.size === roomData.players.length) {

            roomData.players.forEach(player => {
                player.score = 0;
                player.choice = null;
            });

            roomData.currentRound = 0;
            roomData.replayRequests.clear();

            io.to(roomName).emit("restartGame", {
                targetScore: roomData.targetScore
            });
        }
    });
});