const GRID_SIZE = 20;
const container = document.getElementById('grid-container');
const startNodeCoords = { x: 0, y: 0 };
const endNodeCoords = { x: GRID_SIZE - 1, y: GRID_SIZE - 1 };

let grid = []; // 2D array to hold node objects
let currentAction = 'obstacle'; // 'obstacle', 'start', or 'end'

// A* Helper: Node class
class Node {
    constructor(x, y, isWall = false) {
        this.x = x;
        this.y = y;
        this.isWall = isWall;
        this.f = 0; // f = g + h
        this.g = 0; // cost from start to current node
        this.h = 0; // heuristic (estimated cost from current node to end)
        this.parent = null;
        this.htmlElement = null;
    }
}

// A* Helper: Manhattan Distance Heuristic
function heuristic(a, b) {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

// A* Pathfinding Algorithm
function findPath(start, end) {
    let openSet = [start];
    let closedSet = [];

    // Reset G, H, F, and parent for all nodes
    for (let i = 0; i < GRID_SIZE; i++) {
        for (let j = 0; j < GRID_SIZE; j++) {
            grid[i][j].g = 0;
            grid[i][j].h = 0;
            grid[i][j].f = 0;
            grid[i][j].parent = null;
        }
    }

    while (openSet.length > 0) {
        // Find the node in the openSet with the lowest f cost (simple array sort)
        let winner = 0;
        for (let i = 0; i < openSet.length; i++) {
            if (openSet[i].f < openSet[winner].f) {
                winner = i;
            }
        }
        let current = openSet[winner];

        // Found the path
        if (current === end) {
            let path = [];
            let temp = current;
            while (temp.parent) {
                path.push(temp);
                temp = temp.parent;
            }
            return path.reverse();
        }

        // Move current from openSet to closedSet
        openSet.splice(winner, 1);
        closedSet.push(current);

        // Check neighbors
        let neighbors = getNeighbors(current);
        for (let neighbor of neighbors) {
            if (neighbor.isWall || closedSet.includes(neighbor)) {
                continue;
            }

            let tempG = current.g + 1;

            let newPath = false;
            if (openSet.includes(neighbor)) {
                if (tempG < neighbor.g) {
                    neighbor.g = tempG;
                    newPath = true;
                }
            } else {
                neighbor.g = tempG;
                newPath = true;
                openSet.push(neighbor);
            }

            if (newPath) {
                neighbor.h = heuristic(neighbor, end);
                neighbor.f = neighbor.g + neighbor.h;
                neighbor.parent = current;
            }
        }
    }

    // No path found
    return [];
}

// A* Helper: Get valid neighbors (up, down, left, right)
function getNeighbors(node) {
    let neighbors = [];
    let x = node.x;
    let y = node.y;

    // Right
    if (x < GRID_SIZE - 1) neighbors.push(grid[x + 1][y]);
    // Left
    if (x > 0) neighbors.push(grid[x - 1][y]);
    // Down
    if (y < GRID_SIZE - 1) neighbors.push(grid[x][y + 1]);
    // Up
    if (y > 0) neighbors.push(grid[x][y - 1]);

    return neighbors;
}

// Visualization: Draw the path and reset cell colors
function drawPath(path) {
    // Clear previous path
    document.querySelectorAll('.cell').forEach(cell => {
        // Clear 'path' class from all cells except 'start' and 'end'
        if (!cell.classList.contains('start') && !cell.classList.contains('end')) {
            cell.classList.remove('path');
        }
    });

    // Draw new path
    for (let node of path) {
        // Don't mark start or end as 'path'
        if (node.htmlElement && !node.htmlElement.classList.contains('start') && !node.htmlElement.classList.contains('end')) {
            node.htmlElement.classList.add('path');
        }
    }
}

// New: Function to update the coordinates and UI class for a given point (start/end)
function updatePoint(newX, newY, isStart) {
    const oldCoords = isStart ? startNodeCoords : endNodeCoords;
    const className = isStart ? 'start' : 'end';

    // 1. Clear old cell
    const oldNode = grid[oldCoords.x][oldCoords.y];
    oldNode.htmlElement.classList.remove(className);

    // 2. Set new cell
    const newNode = grid[newX][newY];

    // If the new cell was an obstacle, clear it.
    if (newNode.isWall) {
        newNode.isWall = false;
        newNode.htmlElement.classList.remove('obstacle');
    }
    // If the new cell is the *other* node (e.g., setting start on the old end), swap them.
    const otherClassName = isStart ? 'end' : 'start';
    if (newNode.htmlElement.classList.contains(otherClassName)) {
        // Clear the other node's coordinates
        const otherCoords = isStart ? endNodeCoords : startNodeCoords;
        otherCoords.x = -1; // Temp invalid state
        otherCoords.y = -1; // Temp invalid state
        newNode.htmlElement.classList.remove(otherClassName);
    }
    
    newNode.htmlElement.classList.add(className);

    // 3. Update global coordinates
    if (isStart) {
        startNodeCoords.x = newX;
        startNodeCoords.y = newY;
    } else {
        endNodeCoords.x = newX;
        endNodeCoords.y = newY;
    }
}

// User Interaction: Handle cell click
function handleClick(event) {
    const cell = event.target;
    const x = parseInt(cell.dataset.x);
    const y = parseInt(cell.dataset.y);
    const node = grid[x][y];

    const isStartCell = x === startNodeCoords.x && y === startNodeCoords.y;
    const isEndCell = x === endNodeCoords.x && y === endNodeCoords.y;

    if (currentAction === 'obstacle') {
        // Prevent making start/end points obstacles
        if (isStartCell || isEndCell) return;

        // Toggle obstacle status
        node.isWall = !node.isWall;
        cell.classList.toggle('obstacle', node.isWall);

    } else if (currentAction === 'start') {
        if (isEndCell) return; // Cannot set start on end node
        updatePoint(x, y, true);

    } else if (currentAction === 'end') {
        if (isStartCell) return; // Cannot set end on start node
        updatePoint(x, y, false);
    }

    // Recalculate and redraw the path in all cases
    const path = findPath(grid[startNodeCoords.x][startNodeCoords.y], grid[endNodeCoords.x][endNodeCoords.y]);
    drawPath(path);
}

// New: Function to change the current mode
function setMode(mode) {
    currentAction = mode;
    
    // Update button active state
    document.querySelectorAll('#controls button').forEach(btn => {
        btn.classList.remove('active');
    });
    document.getElementById(`mode-${mode}`).classList.add('active');

    // Update display text
    const display = document.getElementById('current-mode-display');
    if (mode === 'obstacle') {
        display.textContent = 'Toggle Obstacle (Click cells to add/remove walls)';
    } else if (mode === 'start') {
        display.textContent = 'Set Start (Click a cell to move the Blue start point)';
    } else if (mode === 'end') {
        display.textContent = 'Set End (Click a cell to move the Red end point)';
    }
}


// Initialization: Build the grid structure and render it
function initGrid() {
    // Initialize the internal grid data structure
    for (let x = 0; x < GRID_SIZE; x++) {
        grid[x] = [];
        for (let y = 0; y < GRID_SIZE; y++) {
            const node = new Node(x, y);
            grid[x][y] = node;
        }
    }

    // Create and attach the HTML elements
    container.style.gridTemplateColumns = `repeat(${GRID_SIZE}, 20px)`;
    container.style.gridTemplateRows = `repeat(${GRID_SIZE}, 20px)`;

    for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.dataset.x = x;
            cell.dataset.y = y;
            cell.addEventListener('click', handleClick);

            grid[x][y].htmlElement = cell;
            container.appendChild(cell);

            // Mark Start and End
            if (x === startNodeCoords.x && y === startNodeCoords.y) {
                cell.classList.add('start');
            } else if (x === endNodeCoords.x && y === endNodeCoords.y) {
                cell.classList.add('end');
            }
        }
    }

    // Setup controls
    document.getElementById('mode-obstacle').addEventListener('click', () => setMode('obstacle'));
    document.getElementById('mode-start').addEventListener('click', () => setMode('start'));
    document.getElementById('mode-end').addEventListener('click', () => setMode('end'));

    // Initial path calculation
    const path = findPath(grid[startNodeCoords.x][startNodeCoords.y], grid[endNodeCoords.x][endNodeCoords.y]);
    drawPath(path);
}

// Run the initialization
window.onload = initGrid;