// Game constants
const CELL_SIZE = 20;
const ROWS = 20;
const COLS = 20;
const CANVAS_WIDTH = COLS * CELL_SIZE;
const CANVAS_HEIGHT = ROWS * CELL_SIZE;

// Game variables
let canvas;
let ctx;
let pacman;
let ghosts = [];
let dots;
let score = 0;
let lives = 3;
let gameLoop;

// Initialize the game
window.onload = function() {
    canvas = document.getElementById('gameCanvas');
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;
    ctx = canvas.getContext('2d');
    
    initializeGame();
    setupEventListeners();
    gameLoop = setInterval(updateGame, 100);
};

// Game objects
class GameObject {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.direction = { x: 0, y: 0 };
    }

    draw() {}
    update() {}
}

class Pacman extends GameObject {
    constructor(x, y) {
        super(x, y);
        this.radius = CELL_SIZE / 2;
    }

    draw() {
        ctx.beginPath();
        ctx.arc(
            this.x * CELL_SIZE + this.radius,
            this.y * CELL_SIZE + this.radius,
            this.radius,
            0.2 * Math.PI,
            1.8 * Math.PI
        );
        ctx.lineTo(this.x * CELL_SIZE + this.radius, this.y * CELL_SIZE + this.radius);
        ctx.fillStyle = 'yellow';
        ctx.fill();
        ctx.closePath();
    }

    update() {
        const newX = this.x + this.direction.x;
        const newY = this.y + this.direction.y;

        if (isValidMove(newX, newY)) {
            this.x = newX;
            this.y = newY;
            checkDotCollision();
        }
    }
}

class Ghost extends GameObject {
    constructor(x, y) {
        super(x, y);
        this.radius = CELL_SIZE / 2;
    }

    draw() {
        ctx.beginPath();
        ctx.arc(
            this.x * CELL_SIZE + this.radius,
            this.y * CELL_SIZE + this.radius,
            this.radius,
            0,
            2 * Math.PI
        );
        ctx.fillStyle = 'red';
        ctx.fill();
        ctx.closePath();
    }

    update() {
        // Simple ghost AI - move towards Pacman
        const dx = pacman.x - this.x;
        const dy = pacman.y - this.y;

        if (Math.random() < 0.8) { // 80% chance to move towards Pacman
            if (Math.abs(dx) > Math.abs(dy)) {
                this.direction.x = dx > 0 ? 1 : -1;
                this.direction.y = 0;
            } else {
                this.direction.x = 0;
                this.direction.y = dy > 0 ? 1 : -1;
            }
        } else { // 20% chance to move randomly
            const directions = [[0, 1], [0, -1], [1, 0], [-1, 0]];
            const randomDir = directions[Math.floor(Math.random() * directions.length)];
            this.direction.x = randomDir[0];
            this.direction.y = randomDir[1];
        }

        const newX = this.x + this.direction.x;
        const newY = this.y + this.direction.y;

        if (isValidMove(newX, newY)) {
            this.x = newX;
            this.y = newY;
        }
    }
}

// Game initialization
function initializeGame() {
    // Create Pacman
    pacman = new Pacman(1, 1);
    
    // Create Ghost
    ghost = new Ghost(COLS - 2, ROWS - 2);
    
    // Create dots
    dots = [];
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            if (row === 0 || row === ROWS - 1 || col === 0 || col === COLS - 1) continue;
            if (Math.random() < 0.7) { // 70% chance to place a dot
                dots.push({ x: col, y: row });
            }
        }
    }
}

// Event listeners for keyboard controls
function setupEventListeners() {
    document.addEventListener('keydown', (event) => {
        switch(event.key) {
            case 'ArrowUp':
                pacman.direction = { x: 0, y: -1 };
                break;
            case 'ArrowDown':
                pacman.direction = { x: 0, y: 1 };
                break;
            case 'ArrowLeft':
                pacman.direction = { x: -1, y: 0 };
                break;
            case 'ArrowRight':
                pacman.direction = { x: 1, y: 0 };
                break;
        }
    });
}

// Game logic functions
function isValidMove(x, y) {
    return x > 0 && x < COLS - 1 && y > 0 && y < ROWS - 1;
}

function checkDotCollision() {
    dots = dots.filter(dot => {
        if (dot.x === pacman.x && dot.y === pacman.y) {
            score += 10;
            document.getElementById('score').textContent = `Score: ${score}`;
            return false;
        }
        return true;
    });

    if (dots.length === 0) {
        alert('You win!');
        resetGame();
    }
}

function checkGhostCollision() {
    if (Math.abs(ghost.x - pacman.x) < 1 && Math.abs(ghost.y - pacman.y) < 1) {
        lives--;
        document.getElementById('lives').textContent = `Lives: ${lives}`;
        
        if (lives <= 0) {
            alert('Game Over!');
            resetGame();
        } else {
            // Reset positions
            pacman.x = 1;
            pacman.y = 1;
            ghost.x = COLS - 2;
            ghost.y = ROWS - 2;
        }
    }
}

function resetGame() {
    score = 0;
    lives = 3;
    document.getElementById('score').textContent = `Score: ${score}`;
    document.getElementById('lives').textContent = `Lives: ${lives}`;
    initializeGame();
}

// Main game loop
function updateGame() {
    // Clear canvas
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    // Draw maze walls
    ctx.strokeStyle = 'blue';
    ctx.strokeRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    // Draw dots
    ctx.fillStyle = 'white';
    dots.forEach(dot => {
        ctx.beginPath();
        ctx.arc(
            dot.x * CELL_SIZE + CELL_SIZE / 2,
            dot.y * CELL_SIZE + CELL_SIZE / 2,
            2,
            0,
            2 * Math.PI
        );
        ctx.fill();
        ctx.closePath();
    });
    
    // Update and draw game objects
    pacman.update();
    pacman.draw();
    
    ghost.update();
    ghost.draw();
    
    // Check collisions
    checkGhostCollision();
}