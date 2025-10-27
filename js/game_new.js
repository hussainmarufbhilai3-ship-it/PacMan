const CELL_SIZE = 20;
const ROWS = 20;
const COLS = 20;
const CANVAS_WIDTH = COLS * CELL_SIZE;
const CANVAS_HEIGHT = ROWS * CELL_SIZE;

let canvas;
let ctx;
let pacman;
let ghosts = [];
let dots;
let score = 0;
let highScore = localStorage.getItem('pacmanHighScore') || 0;
let lives = 3;
let gameLoop;
let gameStarted = false;

// Ghost class with different behaviors
class Ghost {
    constructor(x, y, color, name, behavior) {
        this.x = x;
        this.y = y;
        this.direction = { x: 0, y: 0 };
        this.baseColor = color;
        this.name = name;
        this.behavior = behavior;
        this.scared = false;
        this.speed = 0.8;
        this.initialX = x;
        this.initialY = y;
    }

    draw() {
        ctx.beginPath();
        ctx.fillStyle = this.scared ? 'blue' : this.baseColor;
        
        // Draw ghost body
        ctx.arc(
            this.x * CELL_SIZE + CELL_SIZE / 2,
            this.y * CELL_SIZE + CELL_SIZE / 2,
            CELL_SIZE / 2,
            Math.PI,
            0,
            false
        );
        
        // Draw ghost skirt
        const ghostBottom = this.y * CELL_SIZE + CELL_SIZE;
        ctx.lineTo(this.x * CELL_SIZE + CELL_SIZE, ghostBottom);
        for (let i = 0; i < 3; i++) {
            ctx.lineTo(this.x * CELL_SIZE + CELL_SIZE * (1 - i/3), ghostBottom - 4);
            ctx.lineTo(this.x * CELL_SIZE + CELL_SIZE * (1 - (i+1)/3), ghostBottom);
        }
        
        ctx.fill();
        ctx.closePath();

        // Draw eyes
        const eyeX = this.x * CELL_SIZE + CELL_SIZE / 3;
        const eyeY = this.y * CELL_SIZE + CELL_SIZE / 2;
        
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(eyeX, eyeY, 3, 0, Math.PI * 2);
        ctx.arc(eyeX + CELL_SIZE/3, eyeY, 3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(eyeX + 1, eyeY, 1, 0, Math.PI * 2);
        ctx.arc(eyeX + CELL_SIZE/3 + 1, eyeY, 1, 0, Math.PI * 2);
        ctx.fill();
    }

    update() {
        if (!gameStarted) return;

        let targetX = pacman.x;
        let targetY = pacman.y;

        // Different behaviors for different ghosts
        switch(this.behavior) {
            case 'chase': // Direct chase (Blinky)
                break;
            case 'ambush': // Try to get ahead of Pacman (Inky)
                targetX = pacman.x + pacman.direction.x * 4;
                targetY = pacman.y + pacman.direction.y * 4;
                break;
            case 'intercept': // Target position in front of Pacman (Pinky)
                targetX = pacman.x + pacman.direction.x * 2;
                targetY = pacman.y + pacman.direction.y * 2;
                break;
            case 'random': // Random movement (Clyde)
                if (Math.random() < 0.03) {
                    const directions = [{x:0,y:1}, {x:0,y:-1}, {x:1,y:0}, {x:-1,y:0}];
                    const randomDir = directions[Math.floor(Math.random() * directions.length)];
                    this.direction = randomDir;
                    return;
                }
                break;
        }

        // Calculate direction to target
        const dx = targetX - this.x;
        const dy = targetY - this.y;
        
        if (Math.random() < this.speed) {
            if (Math.abs(dx) > Math.abs(dy)) {
                this.direction = { x: dx > 0 ? 1 : -1, y: 0 };
            } else {
                this.direction = { x: 0, y: dy > 0 ? 1 : -1 };
            }
        }

        const newX = this.x + this.direction.x;
        const newY = this.y + this.direction.y;

        if (isValidMove(newX, newY)) {
            this.x = newX;
            this.y = newY;
        } else {
            // If blocked, try a different direction
            const directions = [{x:0,y:1}, {x:0,y:-1}, {x:1,y:0}, {x:-1,y:0}];
            for (let dir of directions) {
                if (isValidMove(this.x + dir.x, this.y + dir.y)) {
                    this.direction = dir;
                    break;
                }
            }
        }
    }

    reset() {
        this.x = this.initialX;
        this.y = this.initialY;
        this.direction = { x: 0, y: 0 };
        this.scared = false;
    }
}

class Pacman {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.direction = { x: 0, y: 0 };
        this.nextDirection = { x: 0, y: 0 };
        this.angle = 0;
        this.mouthOpen = 0;
        this.mouthDir = 1;
    }

    draw() {
        ctx.save();
        ctx.translate(
            this.x * CELL_SIZE + CELL_SIZE / 2,
            this.y * CELL_SIZE + CELL_SIZE / 2
        );
        
        if (this.direction.x === 1) this.angle = 0;
        else if (this.direction.x === -1) this.angle = Math.PI;
        else if (this.direction.y === -1) this.angle = 3 * Math.PI / 2;
        else if (this.direction.y === 1) this.angle = Math.PI / 2;
        
        ctx.rotate(this.angle);
        
        this.mouthOpen += 0.2 * this.mouthDir;
        if (this.mouthOpen >= 0.5) this.mouthDir = -1;
        if (this.mouthOpen <= 0) this.mouthDir = 1;

        ctx.beginPath();
        ctx.arc(0, 0, CELL_SIZE / 2, this.mouthOpen, 2 * Math.PI - this.mouthOpen);
        ctx.lineTo(0, 0);
        ctx.fillStyle = 'yellow';
        ctx.fill();
        ctx.closePath();
        ctx.restore();
    }

    update() {
        if (this.nextDirection.x !== 0 || this.nextDirection.y !== 0) {
            if (isValidMove(this.x + this.nextDirection.x, this.y + this.nextDirection.y)) {
                this.direction = {...this.nextDirection};
                this.nextDirection = { x: 0, y: 0 };
            }
        }

        const newX = this.x + this.direction.x;
        const newY = this.y + this.direction.y;

        if (isValidMove(newX, newY)) {
            this.x = newX;
            this.y = newY;
            checkDotCollision();
        }
    }
}

function initializeGame() {
    pacman = new Pacman(1, 1);
    
    // Initialize ghosts with different colors and behaviors
    ghosts = [
        new Ghost(COLS - 2, ROWS - 2, '#FF0000', 'Blinky', 'chase'),    // Red ghost
        new Ghost(COLS - 2, 1, '#00FFFF', 'Inky', 'ambush'),    // Cyan ghost
        new Ghost(1, ROWS - 2, '#FFB8FF', 'Pinky', 'intercept'), // Pink ghost
        new Ghost(1, 1, '#FFB852', 'Clyde', 'random')     // Orange ghost
    ];
    
    dots = [];
    score = 0;
    lives = 3;
    gameStarted = false;
    
    // Initialize dots based on maze layout
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            if (MAZE_LAYOUT[row][col] === 1) {
                dots.push({ x: col, y: row });
            }
        }
    }

    updateScore();
    updateLives();
    showReadyText();
}

function startGame() {
    if (!gameStarted) {
        hideReadyText();
        gameStarted = true;
        document.getElementById('startButton').style.display = 'none';
    }
}

// Event listener setup
function setupEventListeners() {
    document.addEventListener('keydown', (event) => {
        if (!gameStarted) return;
        
        switch(event.key) {
            case 'ArrowUp':
                pacman.nextDirection = { x: 0, y: -1 };
                break;
            case 'ArrowDown':
                pacman.nextDirection = { x: 0, y: 1 };
                break;
            case 'ArrowLeft':
                pacman.nextDirection = { x: -1, y: 0 };
                break;
            case 'ArrowRight':
                pacman.nextDirection = { x: 1, y: 0 };
                break;
        }
    });

    document.getElementById('startButton').addEventListener('click', startGame);
}

function updateScore() {
    document.getElementById('score').textContent = score;
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('pacmanHighScore', highScore);
        document.getElementById('highScore').textContent = highScore;
    }
}

function checkGhostCollision() {
    for (let ghost of ghosts) {
        if (Math.abs(ghost.x - pacman.x) < 0.5 && Math.abs(ghost.y - pacman.y) < 0.5) {
            lives--;
            updateLives();
            
            if (lives <= 0) {
                alert('Game Over!');
                resetGame();
            } else {
                resetPositions();
            }
            break;
        }
    }
}

function resetPositions() {
    pacman.x = 1;
    pacman.y = 1;
    pacman.direction = { x: 0, y: 0 };
    pacman.nextDirection = { x: 0, y: 0 };
    
    ghosts.forEach(ghost => ghost.reset());
    
    gameStarted = false;
    showReadyText();
    setTimeout(() => {
        hideReadyText();
        gameStarted = true;
    }, 2000);
}

function updateGame() {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    drawMaze();
    drawDots();
    
    if (gameStarted) {
        pacman.update();
        ghosts.forEach(ghost => ghost.update());
    }
    
    pacman.draw();
    ghosts.forEach(ghost => ghost.draw());
    
    checkGhostCollision();
}

window.onload = function() {
    canvas = document.getElementById('gameCanvas');
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;
    ctx = canvas.getContext('2d');
    
    document.getElementById('highScore').textContent = highScore;
    
    initializeGame();
    setupEventListeners();
    gameLoop = setInterval(updateGame, 100);
};