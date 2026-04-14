const canvas = document.getElementById('graphCanvas');
const ctx = canvas.getContext('2d');

// UI Elements
const defaultBtn = document.querySelector('[data-mode="drag"]');
const modeBtns = document.querySelectorAll('.mode-btn');
const speedSlider = document.getElementById('speed-slider');
const speedValue = document.getElementById('speed-value');
const startBtn = document.getElementById('start-btn');
const resetBtn = document.getElementById('reset-btn');
const clearBtn = document.getElementById('clear-btn');
const statusDisplay = document.getElementById('status-display');
const chromaticDisplay = document.getElementById('chromatic-display');
const nodeCountDisplay = document.getElementById('node-count');
const toastEl = document.getElementById('toast');
const colorLegend = document.getElementById('color-legend');

// State
let nodes = [];
let edges = []; // {u: id, v: id}
let mode = 'drag'; // drag, add_node, remove_node, add_edge, remove_edge
let nextNodeId = 1;
let isAnimating = false;
let animationSpeed = 500;

// Interaction State
let draggedNode = null;
let hoveredNode = null;
let edgeStartNode = null; // for add_edge
let mouseX = 0;
let mouseY = 0;
let isMouseDown = false;

// Drawing Constants
const NODE_RADIUS = 20;

// Distinct Modern Colors for Graph Coloring
const COLORS = [
    '#ef4444', // Red
    '#3b82f6', // Blue
    '#10b981', // Green
    '#f59e0b', // Yellow
    '#8b5cf6', // Purple
    '#ec4899', // Pink
    '#06b6d4', // Cyan
    '#f97316', // Orange
    '#84cc16', // Lime
    '#6366f1'  // Indigo
];

// -------------------------------------------------------------
// Canvas Setup
// -------------------------------------------------------------
function resizeCanvas() {
    const parent = canvas.parentElement;
    canvas.width = parent.clientWidth;
    canvas.height = parent.clientHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas(); // Initial size

// -------------------------------------------------------------
// Graph Utilities
// -------------------------------------------------------------
function createDefaultGraph() {
    nodes = [];
    edges = [];
    nextNodeId = 1;
    
    // Create a pentagon-like structure
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const R = 150;
    
    for (let i = 0; i < 5; i++) {
        const angle = (Math.PI * 2 * i) / 5 - Math.PI / 2;
        addNode(cx + R * Math.cos(angle), cy + R * Math.sin(angle));
    }
    addNode(cx, cy); // center node
    
    // Edges
    addEdge(1, 2);
    addEdge(2, 3);
    addEdge(3, 4);
    addEdge(4, 5);
    addEdge(5, 1);
    addEdge(6, 1);
    addEdge(6, 3);
    addEdge(6, 4);
    
    updateStats();
}

function addNode(x, y) {
    nodes.push({
        id: nextNodeId++,
        x: x,
        y: y,
        colorIndex: -1, // -1 means uncolored
        isHighlight: false // Used during animation
    });
    updateStats();
}

function removeNode(id) {
    nodes = nodes.filter(n => n.id !== id);
    edges = edges.filter(e => e.u !== id && e.v !== id);
    updateStats();
}

function addEdge(u, v) {
    if (u === v) return; // No self loops
    if (edges.some(e => (e.u === u && e.v === v) || (e.u === v && e.v === u))) return;
    edges.push({ u, v });
}

function removeEdge(u, v) {
    edges = edges.filter(e => !((e.u === u && e.v === v) || (e.u === v && e.v === u)));
}

function getAdjacencyList() {
    const adj = {};
    nodes.forEach(n => adj[n.id] = new Set());
    edges.forEach(e => {
        adj[e.u].add(e.v);
        adj[e.v].add(e.u);
    });
    return adj;
}

function getNode(id) {
    return nodes.find(n => n.id === id);
}

function updateStats() {
    nodeCountDisplay.textContent = nodes.length;
    let maxColor = -1;
    nodes.forEach(n => {
        if (n.colorIndex > maxColor) maxColor = n.colorIndex;
    });
    chromaticDisplay.textContent = maxColor > -1 ? (maxColor + 1) : 0;
}

function resetColors() {
    nodes.forEach(n => { n.colorIndex = -1; n.isHighlight = false; });
    updateStats();
    updateLegend(0);
}

function updateLegend(colorCount) {
    colorLegend.innerHTML = '';
    for(let i=0; i<colorCount; i++) {
        const div = document.createElement('div');
        div.className = 'legend-item';
        div.innerHTML = `<div class="legend-color" style="background-color: ${COLORS[i % COLORS.length]}"></div> C${i+1}`;
        colorLegend.appendChild(div);
    }
}

// -------------------------------------------------------------
// UI & Event Interactions
// -------------------------------------------------------------

modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        if (isAnimating) return; // Disable changing modes during animation
        modeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        mode = btn.dataset.mode;
        edgeStartNode = null; // Reset partial edge
        
        if (mode === 'add_node') canvas.style.cursor = 'crosshair';
        else if (mode === 'drag') canvas.style.cursor = 'default';
        else canvas.style.cursor = 'pointer';
    });
});

speedSlider.addEventListener('input', (e) => {
    animationSpeed = parseInt(e.target.value);
    speedValue.textContent = animationSpeed;
});

function getMousePos(evt) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: evt.clientX - rect.left,
        y: evt.clientY - rect.top
    };
}

function checkHover(pos) {
    let hovered = null;
    for (let i = nodes.length - 1; i >= 0; i--) {
        const dx = nodes[i].x - pos.x;
        const dy = nodes[i].y - pos.y;
        if (dx * dx + dy * dy <= NODE_RADIUS * NODE_RADIUS + 20) { // Slight padding for easier click
            hovered = nodes[i];
            break;
        }
    }
    return hovered;
}

// Mouse Events
canvas.addEventListener('mousedown', (e) => {
    if (isAnimating) return;
    const pos = getMousePos(e);
    hoveredNode = checkHover(pos);
    isMouseDown = true;

    if (mode === 'drag' && hoveredNode) {
        draggedNode = hoveredNode;
    } else if (mode === 'add_node') {
        if (nodes.length >= 20) {
            showToast("Maximum 20 nodes allowed");
            return;
        }
        addNode(pos.x, pos.y);
    } else if (mode === 'remove_node' && hoveredNode) {
        removeNode(hoveredNode.id);
    } else if (mode === 'add_edge' && hoveredNode) {
        edgeStartNode = hoveredNode;
    } else if (mode === 'remove_edge') {
        // Check if we clicked on an edge
        if (!hoveredNode) {
            for (let i = 0; i < edges.length; i++) {
                const u = getNode(edges[i].u);
                const v = getNode(edges[i].v);
                if(u && v) {
                    const dist = distToSegment(pos, u, v);
                    if (dist < 10) {
                        removeEdge(u.id, v.id);
                        break;
                    }
                }
            }
        }
    }
});

canvas.addEventListener('mousemove', (e) => {
    const pos = getMousePos(e);
    mouseX = pos.x;
    mouseY = pos.y;
    
    if(!isAnimating && !isMouseDown) {
        hoveredNode = checkHover(pos);
    }

    if (draggedNode && isMouseDown && mode === 'drag') {
        draggedNode.x = pos.x;
        draggedNode.y = pos.y;
    }
});

canvas.addEventListener('mouseup', (e) => {
    isMouseDown = false;
    draggedNode = null;
    
    if (mode === 'add_edge' && edgeStartNode) {
        const pos = getMousePos(e);
        const endNode = checkHover(pos);
        if (endNode && endNode.id !== edgeStartNode.id) {
            addEdge(edgeStartNode.id, endNode.id);
        }
        edgeStartNode = null;
    }
});

// Distance from point p to line segment v-w
function sqr(x) { return x * x }
function dist2(v, w) { return sqr(v.x - w.x) + sqr(v.y - w.y) }
function distToSegmentSquared(p, v, w) {
  let l2 = dist2(v, w);
  if (l2 === 0) return dist2(p, v);
  let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
  t = Math.max(0, Math.min(1, t));
  return dist2(p, { x: v.x + t * (w.x - v.x), y: v.y + t * (w.y - v.y) });
}
function distToSegment(p, v, w) { return Math.sqrt(distToSegmentSquared(p, v, w)); }

function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    setTimeout(() => {
        toastEl.classList.add('hidden');
    }, 2500);
}

// -------------------------------------------------------------
// Algorithm: Greedy Graph Coloring
// -------------------------------------------------------------

function* greedyGraphColoring() {
    const adj = getAdjacencyList();
    const nodeOrder = [...nodes].sort((a,b) => a.id - b.id);
    
    let maxColorUsed = -1;

    for (let i = 0; i < nodeOrder.length; i++) {
        const currentNode = nodeOrder[i];
        
        currentNode.isHighlight = true;
        statusDisplay.textContent = `Analyzing Node ${currentNode.id}`;
        
        yield; // Pause to highlight current node

        // Find used colors by neighbors
        const neighborColors = new Set();
        adj[currentNode.id].forEach(nxId => {
            const nx = getNode(nxId);
            if (nx.colorIndex !== -1) {
                neighborColors.add(nx.colorIndex);
            }
        });

        // Find smallest available color starting from 0
        let color = 0;
        while (neighborColors.has(color)) {
            color++;
        }

        currentNode.colorIndex = color;
        currentNode.isHighlight = false;
        
        if (color > maxColorUsed) {
            maxColorUsed = color;
            updateLegend(maxColorUsed + 1);
        }
        
        statusDisplay.textContent = `Assigned Color ${color + 1} to Node ${currentNode.id}`;
        updateStats();

        yield; // Pause to show assignment
    }
    
    statusDisplay.textContent = `Finished. used ${maxColorUsed + 1} colors.`;
}

let algorithmGenerator = null;

function animateColoring() {
    if (!isAnimating) return;
    
    if (!algorithmGenerator) {
        algorithmGenerator = greedyGraphColoring();
    }
    
    const result = algorithmGenerator.next();
    
    if (result.done) {
        isAnimating = false;
        startBtn.textContent = 'Start Coloring';
        startBtn.disabled = false;
        setUIState(true);
        algorithmGenerator = null;
    } else {
        setTimeout(animateColoring, animationSpeed);
    }
}

function setUIState(enabled) {
    modeBtns.forEach(btn => btn.disabled = !enabled);
    resetBtn.disabled = !enabled;
    clearBtn.disabled = !enabled;
}

startBtn.addEventListener('click', () => {
    if (isAnimating) return;
    if (nodes.length === 0) {
        showToast("Graph is empty!");
        return;
    }
    
    isAnimating = true;
    startBtn.textContent = 'Running...';
    startBtn.disabled = true;
    setUIState(false);
    resetColors();
    statusDisplay.textContent = "Starting algorithm...";
    
    algorithmGenerator = greedyGraphColoring();
    animateColoring();
});

resetBtn.addEventListener('click', () => {
    if (isAnimating) return;
    resetColors();
    statusDisplay.textContent = "Idle";
});

clearBtn.addEventListener('click', () => {
    if (isAnimating) return;
    nodes = [];
    edges = [];
    nextNodeId = 1;
    resetColors();
    statusDisplay.textContent = "Cleared";
});

// -------------------------------------------------------------
// Render Loop
// -------------------------------------------------------------

function draw() {
    // Clear
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Edges
    ctx.lineWidth = 3;
    edges.forEach(e => {
        const u = getNode(e.u);
        const v = getNode(e.v);
        if(!u || !v) return;
        
        // Coloring conflict check
        const isConflict = (!isAnimating && u.colorIndex !== -1 && v.colorIndex !== -1 && u.colorIndex === v.colorIndex);
        
        ctx.beginPath();
        ctx.moveTo(u.x, u.y);
        ctx.lineTo(v.x, v.y);
        ctx.strokeStyle = isConflict ? '#ef4444' : '#475569';
        ctx.stroke();
    });

    // Draw partial edge if adding
    if (mode === 'add_edge' && edgeStartNode) {
        ctx.beginPath();
        ctx.moveTo(edgeStartNode.x, edgeStartNode.y);
        ctx.lineTo(mouseX, mouseY);
        ctx.strokeStyle = '#94a3b8';
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
    }

    // Draw Nodes
    nodes.forEach(n => {
        ctx.beginPath();
        ctx.arc(n.x, n.y, NODE_RADIUS, 0, Math.PI * 2);
        
        if (n.colorIndex !== -1) {
            ctx.fillStyle = COLORS[n.colorIndex % COLORS.length];
        } else {
            ctx.fillStyle = '#1e293b'; // Default uncolored inside
        }
        ctx.fill();

        // Stroke
        ctx.lineWidth = 4;
        if (n.isHighlight) {
            ctx.strokeStyle = '#f8fafc';
            // Pulsing effect
            ctx.shadowColor = '#f8fafc';
            ctx.shadowBlur = 15;
        } else if (n === hoveredNode && !isAnimating) {
            ctx.strokeStyle = '#818cf8';
        } else {
            ctx.strokeStyle = '#64748b';
        }
        ctx.stroke();
        
        ctx.shadowBlur = 0; // reset shadow

        // Label
        ctx.fillStyle = '#f8fafc';
        ctx.font = '600 14px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(n.id, n.x, n.y);
    });

    requestAnimationFrame(draw);
}

// Init
createDefaultGraph();
requestAnimationFrame(draw);
