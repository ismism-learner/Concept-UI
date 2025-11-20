/**
 * Handles the physics and movement logic for nodes.
 */
export class Animator {
    constructor() {
        this.isRunning = true;
        this.time = 0;
    }

    update(nodes, deltaTime) {
        if (!this.isRunning) return;

        this.time += deltaTime;

        nodes.forEach(node => {
            if (node.selected) return; // Don't move selected nodes (user is interacting)

            switch (node.animMode) {
                case 'circle':
                    this.updateCircle(node, this.time);
                    break;
                case 'random':
                    this.updateRandom(node, deltaTime);
                    break;
                case 'infinity':
                    this.updateInfinity(node, this.time);
                    break;
                case 'central':
                    this.updateCentral(node, this.time);
                    break;
            }
        });
    }

    // --- Behaviors ---

    /**
     * Single node moves in a circle around its initial center.
     */
    updateCircle(node, time) {
        if (!node.animData.center) {
            node.animData.center = { x: node.x, y: node.y };
            node.animData.radius = 150;
            node.animData.speed = 0.002;
            node.animData.phase = Math.random() * Math.PI * 2;
        }

        const { center, radius, speed, phase } = node.animData;
        const angle = time * speed + phase;

        node.x = center.x + Math.cos(angle) * radius;
        node.y = center.y + Math.sin(angle) * radius;
    }

    /**
     * Node moves randomly within a bounding box.
     * Implementation: Random walk with boundaries.
     */
    updateRandom(node, dt) {
        if (!node.animData.target) {
            node.animData.origin = { x: node.x, y: node.y };
            node.animData.range = 200;
            node.animData.speed = 0.1; // pixels per ms
            this.pickNewRandomTarget(node);
        }

        // Move towards target
        const dx = node.animData.target.x - node.x;
        const dy = node.animData.target.y - node.y;
        const dist = Math.sqrt(dx*dx + dy*dy);

        if (dist < 5) {
            this.pickNewRandomTarget(node);
        } else {
            const move = node.animData.speed * dt;
            node.x += (dx / dist) * move;
            node.y += (dy / dist) * move;
        }
    }

    pickNewRandomTarget(node) {
        const r = node.animData.range;
        node.animData.target = {
            x: node.animData.origin.x + (Math.random() - 0.5) * 2 * r,
            y: node.animData.origin.y + (Math.random() - 0.5) * 2 * r
        };
    }

    /**
     * Two nodes moving in an inverted 8 (Lemniscate of Bernoulli).
     */
    updateInfinity(node, time) {
        if (!node.animData.center) {
             // This usually requires 2 nodes to look good, but we handle per node.
             // We assume the current pos is the center or near it.
             node.animData.center = { x: node.x, y: node.y };
             node.animData.width = 300; // Width of the 8
             node.animData.speed = 0.0015;
             node.animData.phase = (node.animData.role === 1) ? Math.PI : 0; // If paired, they should be opposite
        }

        const { center, width, speed, phase } = node.animData;
        const t = time * speed + phase;

        // Parametric equation for Lemniscate
        const scale = width / 2;
        const denom = 1 + Math.sin(t) * Math.sin(t);

        node.x = center.x + (scale * Math.cos(t)) / denom;
        node.y = center.y + (scale * Math.cos(t) * Math.sin(t)) / denom;
    }

    /**
     * Centralized motion. 3 nodes orbiting a common center.
     */
    updateCentral(node, time) {
        if (!node.animData.center) {
            // If part of a group, use group center?
            // For now, just orbit around original spot with high eccentricity or specific pattern
            node.animData.center = { x: node.x, y: node.y };
            node.animData.radiusX = 200;
            node.animData.radiusY = 200;
            node.animData.speed = 0.001;
            node.animData.phase = Math.random() * Math.PI * 2;
        }

        const { center, radiusX, radiusY, speed, phase } = node.animData;
        const angle = time * speed + phase;

        // Simple orbit for now.
        // "Centralized motion" could imply moving TOWARDS center, but "3 nodes centralized motion" usually implies a stable system.
        // Let's do a spiraling flower pattern or just orbit.
        node.x = center.x + Math.cos(angle) * radiusX;
        node.y = center.y + Math.sin(angle) * radiusY;
    }

    // --- Application Helpers ---

    applyStatic(nodes) {
        nodes.forEach(n => {
            n.animMode = 'static';
            n.animData = {};
        });
    }

    applyCircle(nodes) {
        nodes.forEach(n => {
            n.animMode = 'circle';
            n.animData = {}; // Reset data to init on next frame
        });
    }

    applyRandom(nodes) {
        nodes.forEach(n => {
            n.animMode = 'random';
            n.animData = {};
        });
    }

    applyInfinity(nodes) {
        // Calculate centroid
        if (nodes.length === 0) return;

        // Find center of selection
        let minX=Infinity, maxX=-Infinity, minY=Infinity, maxY=-Infinity;
        nodes.forEach(n => {
            minX = Math.min(minX, n.x); maxX = Math.max(maxX, n.x);
            minY = Math.min(minY, n.y); maxY = Math.max(maxY, n.y);
        });
        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;

        nodes.forEach((n, i) => {
            n.animMode = 'infinity';
            n.animData = {
                center: { x: centerX, y: centerY },
                width: 400,
                speed: 0.002,
                phase: (i % 2 === 0) ? 0 : Math.PI // Alternate phases for conflict effect
            };
        });
    }

    applyCentral(nodes) {
         // Find center of selection
        if (nodes.length === 0) return;

        let minX=Infinity, maxX=-Infinity, minY=Infinity, maxY=-Infinity;
        nodes.forEach(n => {
            minX = Math.min(minX, n.x); maxX = Math.max(maxX, n.x);
            minY = Math.min(minY, n.y); maxY = Math.max(maxY, n.y);
        });
        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;

        const count = nodes.length;
        nodes.forEach((n, i) => {
            n.animMode = 'central';
             n.animData = {
                center: { x: centerX, y: centerY },
                radiusX: 200,
                radiusY: 200,
                speed: 0.0015,
                phase: (i / count) * Math.PI * 2 // Distribute evenly
            };
        });
    }
}
