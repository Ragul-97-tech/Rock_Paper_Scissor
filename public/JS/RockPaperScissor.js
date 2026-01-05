const rules = {
    rock: ["scissors", "lizard"],
    paper: ["rock", "spock"],
    scissors: ["paper", "lizard"],
    lizard: ["spock", "paper"],
    spock: ["scissors", "rock"]
};

const choices = ["rock", "paper", "scissors", "lizard", "spock"];
let myScore = 0;
let computerScore = 0;
let player1Score = 0;
let player2Score = 0;
let mode = 'computer';
let player1Choice = null;
let difficulty = "easy";
let currentRoom = null;
let playerName = "";
let targetScore = 5;
let isPlayer1 = false;

const buttons = document.querySelectorAll('.buttons-container button');
const resultText = document.getElementById('result');
const modeComputerBtn = document.getElementById('mode-computer');
const modePlayerBtn = document.getElementById('mode-player');
const playersScoreBoard = document.getElementById("playersScoreBoard");
const chosenDisplay = document.getElementById("chosenDisplay");
const easyBtn = document.getElementById("easy");
const mediumBtn = document.getElementById("medium");
const hardBtn = document.getElementById("hard");
const restartBtn = document.getElementById("restartBtn");
const replayBtn = document.getElementById("replayBtn");
const holder = document.querySelector(".holder");

const clientSocket = io();

function clearElement(el) {
    while (el.firstChild) {
        el.removeChild(el.firstChild);
    }
}

function createScoreBoard(label, id) {
    const board = document.createElement("div");
    board.className = "score-board";

    const labelDiv = document.createElement("div");
    labelDiv.textContent = label;

    const scoreDiv = document.createElement("div");
    scoreDiv.id = id;
    scoreDiv.textContent = "0";

    board.appendChild(labelDiv);
    board.appendChild(scoreDiv);

    return board;
}

function showPopup(message) {
    const popup = document.getElementById("popup");
    const popupMessage = document.getElementById("popupMessage");
    popupMessage.textContent = message;
    popup.classList.remove("hidden");
}

function resetGame() {
    myScore = 0;
    computerScore = 0;
    player1Score = 0;
    player2Score = 0;
    player1Choice = null;
    resultText.textContent = "New Game!";

    clearElement(playersScoreBoard);
    if (mode === "computer") {
        playersScoreBoard.appendChild(createScoreBoard("Your Score: ", "myScore"));
        playersScoreBoard.appendChild(createScoreBoard("Computer Score: ", "computerScore"));
    } else {
        playersScoreBoard.appendChild(createScoreBoard("Player 1 Score: ", "player1Score"));
        playersScoreBoard.appendChild(createScoreBoard("Player 2 Score: ", "player2Score"));
    }

    clearElement(chosenDisplay);

    document.getElementById("popup").classList.add("hidden");
}

restartBtn.addEventListener("click", () => {
    restartBtn.disabled = true;
    resetGame();
});

replayBtn.addEventListener("click", () => {
    resetGame();
});

// Switch Modes
modeComputerBtn.addEventListener('click', () => {
    document.querySelector(".difficulty-buttons").style.display = "block";
    mode = 'computer';
    resultText.textContent = 'Player vs Computer mode';
    player1Choice = null;
    myScore = 0;
    computerScore = 0;

    if (currentRoom) {
        clientSocket.emit("leave-room", currentRoom);
        currentRoom = null;
    }

    clearElement(playersScoreBoard);
    playersScoreBoard.appendChild(createScoreBoard("Your Score: ", "myScore"));
    playersScoreBoard.appendChild(createScoreBoard("Computer Score: ", "computerScore"));

    clearElement(chosenDisplay);
});

modePlayerBtn.addEventListener('click', () => {
    document.querySelector(".difficulty-buttons").style.display = "none";
    mode = 'player';
    resultText.textContent = 'Setting up multiplayer...';
    player1Choice = null;
    player1Score = 0;
    player2Score = 0;

    clearElement(playersScoreBoard);
    playersScoreBoard.appendChild(createScoreBoard("Player 1 Score: ", "player1Score"));
    playersScoreBoard.appendChild(createScoreBoard("Player 2 Score: ", "player2Score"));

    clearElement(chosenDisplay);
    createRoom("createRoom");
});

function setDifficulty(level) {
    difficulty = level;
    document.querySelectorAll(".difficulty-buttons button")
        .forEach(b => b.classList.remove("active"));
    document.getElementById(level).classList.add("active");
}

easyBtn.addEventListener("click", () => setDifficulty("easy"));
mediumBtn.addEventListener("click", () => setDifficulty("medium"));
hardBtn.addEventListener("click", () => setDifficulty("hard"));

setDifficulty("easy");

function getComputerChoice(playerChoice) {
    if (difficulty === "easy") {
        return choices[Math.floor(Math.random() * choices.length)];
    }

    if (difficulty === "medium") {
        if (Math.random() > 0.5) {
            return choices[Math.floor(Math.random() * choices.length)];
        }

        else {
            const winningMoves = [];
            for (let move of choices) {
                if (rules[move].includes(playerChoice)) {
                    winningMoves.push(move);
                }
            }
            return winningMoves[Math.floor(Math.random() * winningMoves.length)];
        }
    }

    if (difficulty === "hard") {
        const winningMoves = [];
        for (let move of choices) {
            if (rules[move].includes(playerChoice)) {
                winningMoves.push(move);
            }
        }
        return winningMoves[Math.floor(Math.random() * winningMoves.length)];
    }
}

function opponentPlayer(chosenMode) {
    chosenMode = mode === "computer" ? "mode-computer" : "mode-player";
    document.querySelectorAll(".mode-buttons button")
        .forEach(b => b.classList.remove("active"));
    document.getElementById(chosenMode)?.classList.add("active");
}

modePlayerBtn.addEventListener("click", () => opponentPlayer("player"));
modeComputerBtn.addEventListener("click", () => opponentPlayer("computer"));

opponentPlayer(mode);

function startGame() {
    buttons.forEach(button => {
        button.addEventListener('click', () => {
            restartBtn.disabled = false;
            const choice = button.dataset.choice;

            if (mode === 'computer') {
                const computerChoice = getComputerChoice(choice);
                let roundResolved = false;

                if (choice === computerChoice) {
                    resultText.textContent = `It's a tie! Both chose ${choice}`;
                } else if (rules[choice].includes(computerChoice)) {
                    myScore++;
                    roundResolved = true;
                    resultText.textContent = `You win! ${choice} beats ${computerChoice}`;
                } else {
                    computerScore++;
                    roundResolved = true;
                    resultText.textContent = `You lose! ${computerChoice} beats ${choice}`;
                }

                document.getElementById("myScore").textContent = myScore;
                document.getElementById("computerScore").textContent = computerScore;

                clearElement(chosenDisplay);

                const playerDiv = document.createElement("div");
                playerDiv.textContent = "Player: ";
                const playerImg = document.createElement("img");
                playerImg.src = `IMG/icon-${choice}.svg`;
                playerDiv.appendChild(playerImg);

                const computerDiv = document.createElement("div");
                computerDiv.textContent = "Computer: ";
                const computerImg = document.createElement("img");
                computerImg.src = `IMG/icon-${computerChoice}.svg`;
                computerDiv.appendChild(computerImg);

                chosenDisplay.appendChild(playerDiv);
                chosenDisplay.appendChild(computerDiv);

                if (roundResolved) {
                    if (myScore >= targetScore) {
                        showPopup("You Win!");
                    }
                    else if (computerScore >= targetScore) {
                        showPopup("Computer Wins!");
                    }
                }

                if (myScore >= targetScore || computerChoice >= targetScore) {
                    buttons.forEach(btn => btn.disabled = true);
                }
            }

            else if (mode === 'player') {
                if (!currentRoom) {
                    resultText.textContent = "Not in a room! Please join or create a room.";
                    button.disabled = false;
                    return;
                }

                // Send move to server
                clientSocket.emit("player-move", {
                    room: currentRoom,
                    choice: choice,
                    playerName: playerName
                });

                button.disabled = false;
            }
        });
    });
}

function activeTitle(id) {
    document.querySelectorAll(".room-title h1").forEach(ele => { ele.classList.remove("active"); });
    document.getElementById(id).classList.add("active");
}

function generateRoomCode() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function createRoom(roomType) {
    document.querySelector(".overlay")?.remove();

    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML =
        `<div class="room create-room">
            <div class="room-title">
                <h1 id="createTitle" class="${roomType === 'createRoom' ? 'active' : ''}">Create Room</h1>
                <h1 id="joinTitle" class="${roomType === 'joinRoom' ? 'active' : ''}">Join Room</h1>
            </div>`
        +
        (roomType === "joinRoom" ? `<div class="input-group">
                <label for="roomID">Room ID: </label>
                <input type="text" id="roomID" autocomplete="off" minlength="1" maxlength="6" required>
            </div>` : '')
        +
        `<div class="input-group">
                <label for="playerName">Player Name: </label>
                <input type="text" id="playerName" autocomplete="off" minlength="2" required>
            </div>`
        +
        (roomType === "createRoom" ? `<div class="input-group">
                <label for="targetScore">Target Score: </label>
                <input type="number" id="targetScore" autocomplete="off" min="1" max="20" value="5" required>
            </div>` : "")
        +
        `<button type="submit" class="roomBtn" id="${roomType === "createRoom" ? "createRoomBtn" : "joinRoomBtn"}">
            ${roomType === "createRoom" ? "Create Room" : "Join Room"}
        </button>
        </div>`;

    document.body.appendChild(overlay);

    document.getElementById("joinTitle").addEventListener("click", () => {
        createRoom("joinRoom");
    });

    document.getElementById("createTitle").addEventListener("click", () => {
        createRoom("createRoom");
    });

    const actionBtn = document.getElementById(roomType === "createRoom" ? "createRoomBtn" : "joinRoomBtn");

    actionBtn.addEventListener("click", () => {
        const playerNameInput = document.getElementById("playerName");

        if (!playerNameInput.value.trim()) {
            alert("Please enter your name!");
            return;
        }

        playerName = playerNameInput.value.trim();

        if (roomType === "createRoom") {
            const targetScoreInput = document.getElementById("targetScore");
            targetScore = parseInt(targetScoreInput.value) || 5;
            const roomCode = generateRoomCode();
            currentRoom = roomCode;

            clientSocket.emit("joinWaitingRoom", {
                roomName: roomCode,
                playerName: playerName,
                targetScore: targetScore
            });
        } else {
            const roomIDInput = document.getElementById("roomID");
            if (!roomIDInput.value.trim()) {
                alert("Please enter room ID!");
                return;
            }
            currentRoom = roomIDInput.value.trim().toUpperCase();

            clientSocket.emit("joinWaitingRoom", {
                roomName: currentRoom,
                playerName: playerName
            });
        }
    });
}

function createWaitingRoom(roomCode, players) {
    document.querySelector(".overlay")?.remove();

    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML =
        `<div class="room waitingRoom">
            <h1>Waiting Room</h1>
            <div class="room-code">
                <p>ROOM CODE</p>
                <h1 id="roomCode">${roomCode}</h1>
            </div>
            <div class="playersJoined" id="playersJoined">
                ${players.map(p => `<div class="player-item">${p}</div>`).join('')}
            </div>
            <p style="color: white; margin-top: 10px;">Waiting for opponent...</p>
        </div>`
    ;

    document.querySelector(".overlay")?.addEventListener("click", () => {
        document.querySelector(".overlay").remove();
    });
    document.body.appendChild(overlay);
}

function closeWaitingRoom() {
    document.querySelector(".overlay")?.remove();
}

// Socket event handlers
clientSocket.on("waitingForPlayer", (data) => {
    console.log('Joined room, waiting for another player...');
    isPlayer1 = data.isPlayer1;
    createWaitingRoom(data.roomName, data.players);
});

clientSocket.on("playerJoined", (data) => {
    console.log('Another player joined!');
    const playersJoinedDiv = document.getElementById("playersJoined");
    if (playersJoinedDiv) {
        playersJoinedDiv.innerHTML = data.players.map(player => `<div class="player-item">${player}</div>`).join('');
    }
});

clientSocket.on("startGame", (data) => {
    console.log('Game started!');
    closeWaitingRoom();
    targetScore = data.targetScore;
    resultText.textContent = `Game Started! First to ${targetScore} wins!`;
});

clientSocket.on("roomFull", (roomName) => {
    console.log(`Cannot join. Room ${roomName} is full.`);
    alert(`Room ${roomName} is full or doesn't exist!`);
    currentRoom = null;
    createRoom("joinRoom");
});

clientSocket.on("waitingForOpponent", (data) => {
    resultText.textContent = `You chose ${data.yourChoice}. Waiting for opponent...`;

    clearElement(chosenDisplay);
    const yourDiv = document.createElement("div");
    yourDiv.textContent = "You: ";
    const yourImg = document.createElement("img");
    yourImg.src = `IMG/icon-${data.yourChoice}.svg`;
    yourDiv.appendChild(yourImg);
    chosenDisplay.appendChild(yourDiv);
});

clientSocket.on("roundResult", (data) => {
    player1Score = data.player1Score;
    player2Score = data.player2Score;

    document.getElementById("player1Score").textContent = player1Score;
    document.getElementById("player2Score").textContent = player2Score;

    clearElement(chosenDisplay);

    const player1Div = document.createElement("div");
    player1Div.textContent = `${data.player1Name}: `;
    const player1Img = document.createElement("img");
    player1Img.src = `IMG/icon-${data.player1Choice}.svg`;
    player1Div.appendChild(player1Img);

    const player2Div = document.createElement("div");
    player2Div.textContent = `${data.player2Name}: `;
    const player2Img = document.createElement("img");
    player2Img.src = `IMG/icon-${data.player2Choice}.svg`;
    player2Div.appendChild(player2Img);

    chosenDisplay.appendChild(player1Div);
    chosenDisplay.appendChild(player2Div);

    resultText.textContent = data.message;

    if (data.gameOver) {
        setTimeout(() => {
            showPopup(data.winner);
        }, 1000);
    }
});

replayBtn.addEventListener("click", () => {
   if (!currentRoom) return;

   replayBtn.disabled = true;
   clientSocket.emit("requestReplay", currentRoom);
   resultText.textContent = "Waiting for opponent to replay...";
});

clientSocket.on("opponentWantsReplay", () => {
    resultText.textContent = "Opponent Wants a replay";
});

clientSocket.on("restartGame", (data) => {
    resetGame();
    player1Score = 0;
    player2Score = 0;
    targetScore = data.targetScore;

    document.getElementById("player1Score").textContent = 0;
    document.getElementById("player2Score").textContent = 0;

    replayBtn.disabled = false;
    restartBtn.disabled = true;

    resultText.textContent = `Replay started! First to ${targetScore} wins!`;
});

startGame();
modeComputerBtn.click();