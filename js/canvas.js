import { Node } from './node.js';
import { Link } from './link.js';
import { Group } from './group.js';
import { Animator } from './animator.js';
import { ContextMenu } from './contextMenu.js';

export class CanvasEngine {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');

        this.animator = new Animator();
        this.contextMenu = new ContextMenu(this);
        this.lastTime = performance.now();

        // Camera State
        this.camera = {
            x: 0,
            y: 0,
            zoom: 1,
            minZoom: 0.1,
            maxZoom: 5.0
        };

        // Interaction State
        this.lastMouseX = 0;
        this.lastMouseY = 0;

        this.isPanning = false;
        this.draggedNode = null;
        this.draggedGroup = null; // Add this
        this.hoveredNode = null;

        // Link Creation State
        this.isCreatingLink = false;
        this.linkStartNode = null;
        this.linkStartPort = null; // { node, type, index }
        this.isRightDragLinking = false; // New: Right click drag link

        // Selection State
        this.isBoxSelecting = false;
        this.boxSelectStart = { x: 0, y: 0 };
        this.boxSelectEnd = { x: 0, y: 0 };

        // Resizing State
        this.isResizing = false;
        this.resizeNode = null;
        this.resizeHandle = null; // 'top', 'bottom', 'left', 'right'

        this.suppressContextMenu = false;

        this.currentMouseWorldX = 0;
        this.currentMouseWorldY = 0;

        // Clipboard & History
        this.clipboard = null;
        this.history = [];
        this.MAX_HISTORY = 20;

        // Graph Data
        this.nodes = [];
        this.links = [];
        this.groups = [];

        // Bind events
        this.bindEvents();
        this.resize();
    }

    bindEvents() {
        this.canvas.addEventListener('wheel', (e) => this.handleWheel(e), { passive: false });
        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        this.canvas.addEventListener('dblclick', (e) => this.handleDoubleClick(e));
        this.canvas.addEventListener('contextmenu', (e) => this.handleContextMenu(e));
    }

    resize() {
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = window.innerWidth * dpr;
        this.canvas.height = window.innerHeight * dpr;
        this.canvas.style.width = window.innerWidth + 'px';
        this.canvas.style.height = window.innerHeight + 'px';

        this.ctx.scale(dpr, dpr);
        this.render();
    }

    start() {
        this.loop();
    }

    loop() {
        const now = performance.now();
        const dt = now - this.lastTime;
        this.lastTime = now;

        this.update(dt);
        this.render();
        requestAnimationFrame(() => this.loop());
    }

    update(dt) {
        this.animator.update(this.nodes, dt);
    }

    render() {
        this.ctx.fillStyle = '#1e1e1e';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.save();

        // Apply Camera
        this.ctx.translate(this.canvas.width / 2, this.canvas.height / 2);
        this.ctx.scale(this.camera.zoom, this.camera.zoom);
        this.ctx.translate(-this.camera.x, -this.camera.y);

        // Calculate Viewport for Culling
        const viewLeft = this.camera.x - (this.canvas.width / 2) / this.camera.zoom;
        const viewRight = this.camera.x + (this.canvas.width / 2) / this.camera.zoom;
        const viewTop = this.camera.y - (this.canvas.height / 2) / this.camera.zoom;
        const viewBottom = this.camera.y + (this.canvas.height / 2) / this.camera.zoom;

        this.drawGrid();

        // Draw Groups
        this.groups.forEach(group => group.render(this.ctx, this.camera.zoom));

        // Draw Links
        // Optimization: Cull Links
        const linkBuffer = 100;
        const lViewLeft = viewLeft - linkBuffer;
        const lViewRight = viewRight + linkBuffer;
        const lViewTop = viewTop - linkBuffer;
        const lViewBottom = viewBottom + linkBuffer;

        this.links.forEach(link => {
            const start = link.fromNode;
            const end = link.toNode;

            // Simple cull: if both nodes are out of view on the same side, link is likely out
            if (start.x > lViewRight && end.x > lViewRight) return;
            if (start.x + start.width < lViewLeft && end.x + end.width < lViewLeft) return;
            if (start.y > lViewBottom && end.y > lViewBottom) return;
            if (start.y + start.height < lViewTop && end.y + end.height < lViewTop) return;

            link.render(this.ctx);
        });

        // Draw Active Link Creation Line (Port Drag or Right Click Drag)
        if (this.isCreatingLink) {
            this.ctx.beginPath();
            let startX, startY;

            if (this.linkStartPort) {
                // Port Drag
                const isInput = this.linkStartPort.type === 'input';
                const pos = this.linkStartPort.node.getPortPosition(isInput, this.linkStartPort.index);
                startX = pos.x;
                startY = pos.y;
            } else if (this.linkStartNode) {
                // Right Click Node Drag (Link from center/default out)
                // Default to right side center
                startX = this.linkStartNode.x + this.linkStartNode.width;
                startY = this.linkStartNode.y + this.linkStartNode.height / 2;
            }

            if (startX !== undefined) {
                this.ctx.moveTo(startX, startY);
                // Bezier to mouse
                const midX = (startX + this.currentMouseWorldX) / 2;
                this.ctx.bezierCurveTo(midX, startY, midX, this.currentMouseWorldY, this.currentMouseWorldX, this.currentMouseWorldY);

                this.ctx.strokeStyle = '#fff';
                this.ctx.lineWidth = 2;
                this.ctx.setLineDash([5, 5]);
                this.ctx.stroke();
                this.ctx.setLineDash([]);
            }
        }

        // Draw Selection Box
        if (this.isBoxSelecting) {
            const sx = this.boxSelectStart.x;
            const sy = this.boxSelectStart.y;
            const ex = this.boxSelectEnd.x;
            const ey = this.boxSelectEnd.y;

            // Convert to world rect for logic, but draw relative to world transform
            this.ctx.fillStyle = 'rgba(100, 181, 246, 0.2)';
            this.ctx.strokeStyle = '#64b5f6';
            this.ctx.lineWidth = 1 / this.camera.zoom;

            this.ctx.beginPath();
            this.ctx.rect(sx, sy, ex - sx, ey - sy);
            this.ctx.fill();
            this.ctx.stroke();
        }

        // Draw Nodes
        // Render selected nodes last so they are on top
        // Optimization: Culling
        // Expand viewport slightly to avoid popping
        const buffer = 100;

        const visibleNodes = this.nodes.filter(node => {
            return node.x + node.width > viewLeft - buffer &&
                   node.x < viewRight + buffer &&
                   node.y + node.height > viewTop - buffer &&
                   node.y < viewBottom + buffer;
        });

        visibleNodes.forEach(node => {
            if (!node.selected) node.render(this.ctx, this.camera.zoom);
        });
        visibleNodes.forEach(node => {
            if (node.selected) node.render(this.ctx, this.camera.zoom);
        });

        this.ctx.restore();
    }

    drawGrid() {
        const gridSize = 50;
        const largeGridSize = 250;

        const left = this.camera.x - (this.canvas.width / 2) / this.camera.zoom;
        const right = this.camera.x + (this.canvas.width / 2) / this.camera.zoom;
        const top = this.camera.y - (this.canvas.height / 2) / this.camera.zoom;
        const bottom = this.camera.y + (this.canvas.height / 2) / this.camera.zoom;

        this.ctx.lineWidth = 1 / this.camera.zoom;

        if (this.camera.zoom > 0.5) {
            this.ctx.strokeStyle = '#2a2a2a';
            this.ctx.beginPath();
            const startX = Math.floor(left / gridSize) * gridSize;
            const startY = Math.floor(top / gridSize) * gridSize;

            for (let x = startX; x <= right; x += gridSize) {
                this.ctx.moveTo(x, top);
                this.ctx.lineTo(x, bottom);
            }
            for (let y = startY; y <= bottom; y += gridSize) {
                this.ctx.moveTo(left, y);
                this.ctx.lineTo(right, y);
            }
            this.ctx.stroke();
        }

        this.ctx.strokeStyle = '#111';
        this.ctx.beginPath();
        const startXLarge = Math.floor(left / largeGridSize) * largeGridSize;
        const startYLarge = Math.floor(top / largeGridSize) * largeGridSize;

        for (let x = startXLarge; x <= right; x += largeGridSize) {
            this.ctx.moveTo(x, top);
            this.ctx.lineTo(x, bottom);
        }
        for (let y = startYLarge; y <= bottom; y += largeGridSize) {
            this.ctx.moveTo(left, y);
            this.ctx.lineTo(right, y);
        }
        this.ctx.stroke();
    }

    createNodeAtCenter() {
        const node = new Node(this.camera.x - 110, this.camera.y - 60);
        this.nodes.push(node);
    }

    stressTest() {
        console.log("Starting Stress Test...");
        const startX = this.camera.x;
        const startY = this.camera.y;
        const cols = 100;
        const rows = 100;
        const spacing = 300;

        const newNodes = [];
        const newLinks = [];

        for(let i=0; i<cols; i++) {
            for(let j=0; j<rows; j++) {
                const n = new Node(startX + i*spacing, startY + j*spacing, `Node ${i}-${j}`, "Stress Test Node");
                newNodes.push(n);

                // Link to previous in row
                if (i > 0) {
                    const prev = newNodes[newNodes.length - 2];
                    newLinks.push(new Link(prev, n, "", 0, 0));
                }
                // Link to previous in col
                if (j > 0) {
                    const prev = newNodes[newNodes.length - 1 - cols]; // Not quite right index math for grid but ok
                    // simple: just link to random previous
                    // newLinks.push(new Link(newNodes[Math.floor(Math.random()*newNodes.length)], n));
                }
            }
        }

        this.nodes.push(...newNodes);
        this.links.push(...newLinks);
        console.log(`Added ${newNodes.length} nodes and ${newLinks.length} links.`);
        this.render();
    }

    createGroupFromSelection() {
        const selectedNodes = this.nodes.filter(n => n.selected);
        if (selectedNodes.length > 0) {
            const group = new Group(selectedNodes);
            this.groups.push(group);
            // Deselect nodes
            selectedNodes.forEach(n => n.selected = false);
        }
    }

    exportJSON() {
        const data = {
            version: 1,
            camera: this.camera,
            nodes: this.nodes.map(n => ({
                id: n.id,
                x: n.x,
                y: n.y,
                width: n.width,
                height: n.height,
                title: n.title,
                content: n.content,
                animMode: n.animMode,
                animData: n.animData,
                inputs: n.inputs,
                outputs: n.outputs
            })),
            links: this.links.map(l => ({
                id: l.id,
                from: l.fromNode.id,
                to: l.toNode.id,
                text: l.text,
                fromPort: l.fromPort,
                toPort: l.toPort
            })),
            groups: this.groups.map(g => ({
                id: g.id,
                title: g.title,
                nodeIds: g.nodes.map(n => n.id)
            }))
        };
        return JSON.stringify(data, null, 2);
    }

    // --- History & Clipboard ---

    saveState() {
        const state = this.exportJSON(true); // true = internal export (no camera needed usually, but fine)
        this.history.push(state);
        if (this.history.length > this.MAX_HISTORY) {
            this.history.shift();
        }
    }

    undo() {
        if (this.history.length === 0) return;
        const prevState = this.history.pop();
        this.importJSON(prevState, true); // true = restore mode (don't reset camera if possible)
    }

    copySelection() {
        const selected = this.nodes.filter(n => n.selected);
        if (selected.length === 0) return;

        const data = selected.map(n => ({
            ...n, // Copy properties
            id: undefined, // Clear ID
            selected: false
        }));
        this.clipboard = JSON.stringify(data);
    }

    paste() {
        if (!this.clipboard) return;
        this.saveState(); // Save before paste

        try {
            const nodesData = JSON.parse(this.clipboard);
            const newNodes = [];

            // Calculate bounding box center of clipboard data
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            nodesData.forEach(n => {
                minX = Math.min(minX, n.x);
                minY = Math.min(minY, n.y);
                maxX = Math.max(maxX, n.x + n.width);
                maxY = Math.max(maxY, n.y + n.height);
            });
            const centerX = (minX + maxX) / 2;
            const centerY = (minY + maxY) / 2;

            // Target Position: Mouse Position (World)
            const targetX = this.currentMouseWorldX;
            const targetY = this.currentMouseWorldY;

            nodesData.forEach(data => {
                // Offset from center
                const offsetX = data.x - centerX;
                const offsetY = data.y - centerY;

                const node = new Node(targetX + offsetX, targetY + offsetY, data.title, data.content);
                node.width = data.width;
                node.height = data.height;
                node.animMode = data.animMode;
                node.animData = data.animData || {};
                node.inputs = data.inputs;
                node.outputs = data.outputs;
                // Select new nodes
                node.selected = true;
                this.nodes.push(node);
                newNodes.push(node);
            });

            // Deselect others
            this.nodes.forEach(n => {
                if (!newNodes.includes(n)) n.selected = false;
            });

        } catch (e) {
            console.error("Paste failed", e);
        }
    }

    deleteSelection() {
        const selected = this.nodes.filter(n => n.selected);
        if (selected.length === 0) return;

        this.saveState();

        // Remove Nodes
        this.nodes = this.nodes.filter(n => !n.selected);

        // Remove Links connected to deleted nodes
        this.links = this.links.filter(l => {
            const fromExists = this.nodes.includes(l.fromNode);
            const toExists = this.nodes.includes(l.toNode);
            return fromExists && toExists;
        });

        // Remove from Groups
        this.groups.forEach(g => {
            g.nodes = g.nodes.filter(n => !selected.includes(n));
        });
        // Remove empty groups? Maybe keep empty groups
    }

    importJSON(jsonStr, restoreMode = false) {
        try {
            const data = JSON.parse(jsonStr);

            // Restore Camera (Only if not undoing/internal restore, or optional)
            if (!restoreMode && data.camera) this.camera = data.camera;

            // Restore Nodes
            this.nodes = data.nodes.map(nData => {
                const n = new Node(nData.x, nData.y, nData.title, nData.content);
                n.id = nData.id;
                n.width = nData.width;
                n.height = nData.height;
                n.animMode = nData.animMode || 'static';
                n.animData = nData.animData || {};
                n.inputs = nData.inputs || [{label: "In"}];
                n.outputs = nData.outputs || [{label: "Out"}];
                return n;
            });

            // Restore Links
            this.links = [];
            data.links.forEach(lData => {
                const from = this.nodes.find(n => n.id === lData.from);
                const to = this.nodes.find(n => n.id === lData.to);
                if (from && to) {
                    const l = new Link(from, to, lData.text, lData.fromPort || 0, lData.toPort || 0);
                    l.id = lData.id;
                    this.links.push(l);
                }
            });

            // Restore Groups
            this.groups = [];
            if (data.groups) {
                data.groups.forEach(gData => {
                    const members = this.nodes.filter(n => gData.nodeIds.includes(n.id));
                    const g = new Group(members, gData.title);
                    g.id = gData.id;
                    this.groups.push(g);
                });
            }

            this.render();
            console.log("Loaded graph successfully.");
        } catch (e) {
            console.error("Failed to load JSON", e);
            alert("Failed to load file.");
        }
    }

    // --- Helpers ---

    screenToWorld(screenX, screenY) {
        const worldX = this.camera.x + (screenX - this.canvas.width / 2) / this.camera.zoom;
        const worldY = this.camera.y + (screenY - this.canvas.height / 2) / this.camera.zoom;
        return { x: worldX, y: worldY };
    }

    // --- Input Handling ---

    handleWheel(e) {
        e.preventDefault();
        const zoomSensitivity = 0.001;
        const delta = -e.deltaY * zoomSensitivity;
        const newZoom = Math.min(this.camera.maxZoom, Math.max(this.camera.minZoom, this.camera.zoom * (1 + delta)));

        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const worldPos = this.screenToWorld(mouseX, mouseY);

        this.camera.zoom = newZoom;
        this.camera.x = worldPos.x - (mouseX - this.canvas.width / 2) / this.camera.zoom;
        this.camera.y = worldPos.y - (mouseY - this.canvas.height / 2) / this.camera.zoom;
    }

    handleMouseDown(e) {
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        const worldPos = this.screenToWorld(e.clientX, e.clientY);

        // Check for Hit (Reverse Order)
        let hitNode = null;
        let hitPort = null;

        // Scan nodes
        for (let i = this.nodes.length - 1; i >= 0; i--) {
            const n = this.nodes[i];

            // Check Ports first
            const port = n.getPortAt(worldPos.x, worldPos.y);
            if (port) {
                hitPort = port;
                hitNode = n;
                break;
            }

            // Check Resize Handles (if selected or similar? For now just check if edge hit)
            if (n.getResizeHandle) { // Ensure method exists
                const handle = n.getResizeHandle(worldPos.x, worldPos.y, this.camera.zoom);
                if (handle) {
                    this.isResizing = true;
                    this.resizeNode = n;
                    this.resizeHandle = handle;
                    return; // Stop processing
                }
            }

            // Check Body
            if (n.isPointInside(worldPos.x, worldPos.y)) {
                hitNode = n;
                break;
            }
        }

        // Check Group Header
        let hitGroup = null;
        if (!hitNode && !hitPort) {
             for (let i = this.groups.length - 1; i >= 0; i--) {
                if (this.groups[i].isPointInHeader(worldPos.x, worldPos.y)) {
                    hitGroup = this.groups[i];
                    break;
                }
            }
        }

        // Right Click
        if (e.button === 2) {
            if (hitNode) {
                // Start Right Drag Link (Potential)
                this.isRightDragLinking = true;
                this.linkStartNode = hitNode;
                this.currentMouseWorldX = worldPos.x;
                this.currentMouseWorldY = worldPos.y;
                return;
            } else {
                // Pan
                this.isPanning = true;
                return;
            }
        }

        // Middle Click -> Pan
        if (e.button === 1) {
            this.isPanning = true;
            return;
        }

        // Left Click
        if (e.button === 0) {
            if (e.ctrlKey && !hitNode && !hitPort && !hitGroup) {
                // Start Box Selection
                this.isBoxSelecting = true;
                this.boxSelectStart = { x: worldPos.x, y: worldPos.y };
                this.boxSelectEnd = { x: worldPos.x, y: worldPos.y };
                return;
            }

            if (hitPort) {
                // Start Port Linking
                this.isCreatingLink = true;
                this.linkStartPort = hitPort;
                this.currentMouseWorldX = worldPos.x;
                this.currentMouseWorldY = worldPos.y;
            } else if (hitNode) {
                // Drag Node
                this.draggedNode = hitNode;

                if (!e.ctrlKey) {
                    this.nodes.forEach(n => n.selected = false);
                }
                hitNode.selected = true;
            } else if (hitGroup) {
                // Drag Group
                this.draggedGroup = hitGroup;
            } else {
                // Clicked on empty space -> Deselect all
                this.nodes.forEach(n => n.selected = false);
                this.isPanning = true; // Fallback to pan
            }
        }
    }

    handleMouseMove(e) {
        const dx = e.clientX - this.lastMouseX;
        const dy = e.clientY - this.lastMouseY;
        const worldPos = this.screenToWorld(e.clientX, e.clientY);

        this.currentMouseWorldX = worldPos.x;
        this.currentMouseWorldY = worldPos.y;

        // Cursor Logic (Resize)
        if (!this.isResizing && !this.isDragging && !this.isPanning) {
            let cursor = 'default';
            // Check nodes for resize handles
             for (let i = this.nodes.length - 1; i >= 0; i--) {
                if (this.nodes[i].selected && this.nodes[i].getResizeHandle) {
                    const handle = this.nodes[i].getResizeHandle(worldPos.x, worldPos.y, this.camera.zoom);
                    if (handle) {
                        if (handle === 'left' || handle === 'right') cursor = 'ew-resize';
                        if (handle === 'top' || handle === 'bottom') cursor = 'ns-resize';
                        break;
                    }
                }
            }
            this.canvas.style.cursor = cursor;
        }

        if (this.isPanning) {
            this.camera.x -= dx / this.camera.zoom;
            this.camera.y -= dy / this.camera.zoom;
        }

        if (this.draggedNode) {
            const moveX = dx / this.camera.zoom;
            const moveY = dy / this.camera.zoom;

            if (this.draggedNode.selected) {
                // Move all selected nodes
                this.nodes.forEach(n => {
                    if (n.selected) {
                        n.x += moveX;
                        n.y += moveY;
                    }
                });
            } else {
                // Move just this one
                this.draggedNode.x += moveX;
                this.draggedNode.y += moveY;
            }
        }

        if (this.draggedGroup) {
            const dWx = dx / this.camera.zoom;
            const dWy = dy / this.camera.zoom;
            this.draggedGroup.nodes.forEach(n => {
                n.x += dWx;
                n.y += dWy;
            });
        }

        if (this.isResizing && this.resizeNode) {
             const dWx = dx / this.camera.zoom;
             const dWy = dy / this.camera.zoom;
             const minSize = 50;

             if (this.resizeHandle === 'right') {
                 this.resizeNode.width = Math.max(minSize, this.resizeNode.width + dWx);
             } else if (this.resizeHandle === 'left') {
                 const newW = Math.max(minSize, this.resizeNode.width - dWx);
                 if (newW !== this.resizeNode.width) {
                     this.resizeNode.x += dWx;
                     this.resizeNode.width = newW;
                 }
             } else if (this.resizeHandle === 'bottom') {
                 this.resizeNode.height = Math.max(minSize, this.resizeNode.height + dWy);
             } else if (this.resizeHandle === 'top') {
                 const newH = Math.max(minSize, this.resizeNode.height - dWy);
                 if (newH !== this.resizeNode.height) {
                     this.resizeNode.y += dWy;
                     this.resizeNode.height = newH;
                 }
             }
        }

        // Right Click Link Logic
        if (this.isRightDragLinking) {
             // Check if moved enough to start "linking" visualization
             const dist = Math.hypot(worldPos.x - this.linkStartNode.x, worldPos.y - this.linkStartNode.y);
             if (dist > 20) {
                 this.isCreatingLink = true;
             }
        }

        if (this.isBoxSelecting) {
            this.boxSelectEnd = { x: worldPos.x, y: worldPos.y };
        }

        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
    }

    handleMouseUp(e) {
        const worldPos = this.screenToWorld(e.clientX, e.clientY);

        // Check if we moved nodes (Drag End)
        if (this.draggedNode || this.draggedGroup || (this.isResizing && this.resizeNode)) {
            // Only save if position/size actually changed?
            // For simplicity, save on every drag end. Optimizations can come later.
            this.saveState();
        }

        if (this.isCreatingLink) {
            let hitNode = null;
            let hitPort = null;

            // Find hit
            for (let i = this.nodes.length - 1; i >= 0; i--) {
                if (this.nodes[i].isPointInside(worldPos.x, worldPos.y)) {
                    hitNode = this.nodes[i];
                    hitPort = this.nodes[i].getPortAt(worldPos.x, worldPos.y);
                    break;
                }
            }

            // Case 1: Port to Port Drag
            if (this.linkStartPort && hitPort) {
                const start = this.linkStartPort;
                const end = hitPort;
                if (start.node !== end.node && start.type !== end.type) {
                    let fromNode, toNode, fromIdx, toIdx;
                    if (start.type === 'output') {
                        fromNode = start.node; fromIdx = start.index;
                        toNode = end.node; toIdx = end.index;
                    } else {
                        fromNode = end.node; fromIdx = end.index;
                        toNode = start.node; toIdx = start.index;
                    }
                    this.links.push(new Link(fromNode, toNode, "", fromIdx, toIdx));
                }
            }
            // Case 2: Right Drag Node to Node (Smart Connect)
            else if (this.isRightDragLinking && hitNode && hitNode !== this.linkStartNode) {
                // Auto-connect: Use first output of source to first input of target
                const fromNode = this.linkStartNode;
                const toNode = hitNode;
                if (fromNode.outputs.length > 0 && toNode.inputs.length > 0) {
                    this.links.push(new Link(fromNode, toNode, "", 0, 0));
                }
                this.suppressContextMenu = true; // Don't show menu after drag link
            }
        }

        // If we were right-drag-linking but didn't hit a target, we still might want to suppress menu if we dragged far?
        // But for now, let's just suppress if we actually linked.
        // Actually, usually if you drag a canvas pan, you also suppress.
        // If we panned with right click (if enabled), suppress.
        // Here right click on node = drag link.
        if (this.isRightDragLinking) {
             const dist = Math.hypot(worldPos.x - this.linkStartNode.x, worldPos.y - this.linkStartNode.y);
             if (dist > 10) this.suppressContextMenu = true;
        }

        if (this.isBoxSelecting) {
            // Calculate Bounds
            const x1 = Math.min(this.boxSelectStart.x, this.boxSelectEnd.x);
            const y1 = Math.min(this.boxSelectStart.y, this.boxSelectEnd.y);
            const x2 = Math.max(this.boxSelectStart.x, this.boxSelectEnd.x);
            const y2 = Math.max(this.boxSelectStart.y, this.boxSelectEnd.y);

            // Select Nodes inside
            this.nodes.forEach(n => {
                // Check intersection (simplified: center or overlap)
                // Let's check if node center is inside
                const cx = n.x + n.width/2;
                const cy = n.y + n.height/2;
                if (cx >= x1 && cx <= x2 && cy >= y1 && cy <= y2) {
                    n.selected = true;
                }
            });
        }

        this.isPanning = false;
        this.draggedNode = null;
        this.draggedGroup = null;
        this.isBoxSelecting = false;
        this.isResizing = false;
        this.resizeNode = null;

        // Clear Link State
        this.isCreatingLink = false;
        this.linkStartPort = null;
        this.linkStartNode = null;
        this.isRightDragLinking = false;
    }

    handleContextMenu(e) {
        e.preventDefault();

        if (this.suppressContextMenu) {
            this.suppressContextMenu = false;
            return;
        }

        const worldPos = this.screenToWorld(e.clientX, e.clientY);

        for (let i = this.nodes.length - 1; i >= 0; i--) {
            if (this.nodes[i].isPointInside(worldPos.x, worldPos.y)) {
                this.contextMenu.show(e.clientX, e.clientY, this.nodes[i]);
                return;
            }
        }
    }

    handleDoubleClick(e) {
        const worldPos = this.screenToWorld(e.clientX, e.clientY);

        // Check nodes
        for (let i = this.nodes.length - 1; i >= 0; i--) {
            const node = this.nodes[i];
            if (node.isPointInHeader(worldPos.x, worldPos.y)) {
                this.showTextEditor(node.x + 10, node.y + 5, node.title, (val) => node.title = val, true);
                return;
            }
            if (node.isPointInBody(worldPos.x, worldPos.y)) {
                this.showTextEditor(node.x + 10, node.y + 35, node.content, (val) => node.content = val, false);
                return;
            }
        }

        // Check groups
        for (let i = this.groups.length - 1; i >= 0; i--) {
            const group = this.groups[i];
            if (worldPos.x >= group.bounds.x && worldPos.x <= group.bounds.x + group.bounds.w &&
                worldPos.y >= group.bounds.y && worldPos.y <= group.bounds.y + 40) {
                 this.showTextEditor(group.bounds.x + 20, group.bounds.y + 5, group.title, (val) => group.title = val, true);
                 return;
            }
        }

        // Check links
        for (let i = 0; i < this.links.length; i++) {
            const link = this.links[i];
            if (link.isPointNear(worldPos.x, worldPos.y)) {
                const start = link.fromNode.getPortPosition(false, link.fromPort);
                const end = link.toNode.getPortPosition(true, link.toPort);
                const midX = (start.x + end.x) / 2;
                const midY = (start.y + end.y) / 2;

                this.showTextEditor(midX, midY, link.text, (val) => link.text = val, true);
                return;
            }
        }

        // If nothing hit, create new node
        this.saveState();
        const newNode = new Node(worldPos.x, worldPos.y);
        this.nodes.push(newNode);
    }

    createGroupFromSelection() {
        const selectedNodes = this.nodes.filter(n => n.selected);
        if (selectedNodes.length > 0) {
            this.saveState();
            const group = new Group(selectedNodes);
            this.groups.push(group);
            // Deselect nodes
            selectedNodes.forEach(n => n.selected = false);
        }
    }

    showTextEditor(worldX, worldY, initialValue, callback, isSingleLine) {
        // Convert world pos to screen pos
        const screenX = (worldX - this.camera.x) * this.camera.zoom + this.canvas.width / 2;
        const screenY = (worldY - this.camera.y) * this.camera.zoom + this.canvas.height / 2;

        const input = document.createElement(isSingleLine ? 'input' : 'textarea');
        input.value = initialValue;
        input.style.position = 'absolute';
        input.style.left = `${screenX}px`;
        input.style.top = `${screenY}px`;
        input.style.zIndex = '100';
        input.style.background = '#222';
        input.style.color = '#fff';
        input.style.border = '1px solid #666';
        input.style.padding = '5px';
        input.style.fontSize = '14px';
        input.style.fontFamily = 'Segoe UI, sans-serif';

        if (!isSingleLine) {
            input.style.width = '200px';
            input.style.height = '100px';
            input.style.resize = 'both';
        }

        document.body.appendChild(input);
        input.focus();
        input.select();

        const commit = () => {
            this.saveState(); // Save before commit? Actually save current state before applying change.
            // No, undo restores PREVIOUS state. So save CURRENT state before applying.
            // But wait, if I saveState() here, it saves the state with old text.
            // Then I apply new text.
            // Undo -> Pops -> Loads state with old text. Correct.

            const newValue = input.value;
            if (newValue !== initialValue) { // Only save if changed
                callback(newValue);
            }
            if (document.body.contains(input)) {
                document.body.removeChild(input);
            }
        };

        // Commit on Blur or Enter (if single line)
        input.addEventListener('blur', commit);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && (isSingleLine || e.ctrlKey)) {
                commit();
            }
            if (e.key === 'Escape') {
                if (document.body.contains(input)) {
                    document.body.removeChild(input);
                }
            }
        });
    }
}
