export class Node {
    constructor(x, y, title = "New Concept", content = "") {
        this.id = crypto.randomUUID();
        this.x = x;
        this.y = y;
        this.width = 220;
        this.height = 120;

        this.title = title;
        this.content = content;

        this.selected = false;
        this.color = '#353535';
        this.headerColor = '#4a4a4a';
        this.textColor = '#e0e0e0';
        this.borderColor = '#555';
        this.selectedBorderColor = '#e0e0e0';

        // Header height const
        this.headerHeight = 30;

        // Animation State
        this.animMode = 'static'; // static, circle, random, infinity, central
        this.animData = {}; // Store radius, angle, speed, center, etc.

        // Ports
        this.inputs = [];  // Array of { label: string }
        this.outputs = []; // Array of { label: string }

        // Init with default ports
        this.addInput("In");
        this.addOutput("Out");
    }

    addInput(label = "Input") {
        this.inputs.push({ label });
    }

    removeInput() {
        this.inputs.pop();
    }

    addOutput(label = "Output") {
        this.outputs.push({ label });
    }

    removeOutput() {
        this.outputs.pop();
    }

    isPointInside(x, y) {
        return x >= this.x && x <= this.x + this.width &&
               y >= this.y && y <= this.y + this.height;
    }

    isPointInHeader(x, y) {
        return x >= this.x && x <= this.x + this.width &&
               y >= this.y && y <= this.y + this.headerHeight;
    }

    isPointInBody(x, y) {
        return x >= this.x && x <= this.x + this.width &&
               y >= this.y + this.headerHeight && y <= this.y + this.height;
    }

    getResizeHandle(x, y, zoom) {
        const margin = 10 / zoom; // Scale margin by zoom to make it easier to hit when zoomed out
        const w = this.width;
        const h = this.height;

        // Right Edge
        if (x >= this.x + w - margin && x <= this.x + w + margin &&
            y >= this.y && y <= this.y + h) {
            return 'right';
        }
        // Left Edge
        if (x >= this.x - margin && x <= this.x + margin &&
            y >= this.y && y <= this.y + h) {
            return 'left';
        }
        // Bottom Edge
        if (x >= this.x && x <= this.x + w &&
            y >= this.y + h - margin && y <= this.y + h + margin) {
            return 'bottom';
        }
        // Top Edge
        if (x >= this.x && x <= this.x + w &&
            y >= this.y - margin && y <= this.y + margin) {
            return 'top';
        }
        return null;
    }

    // Returns the position of a specific port
    getPortPosition(isInput, index) {
        const portSpacing = 20;
        const startY = this.y + this.headerHeight + 20;
        const margin = 10; // Indentation from edge

        if (isInput) {
            // Left side (inside)
            const y = startY + index * portSpacing;
            return { x: this.x + margin, y: y };
        } else {
            // Right side (inside)
            const y = startY + index * portSpacing;
            return { x: this.x + this.width - margin, y: y };
        }
    }

    // Hit test for ports
    getPortAt(x, y) {
        const portRadius = 8; // Hit area slightly larger than visual
        const portSpacing = 20;
        const startY = this.y + this.headerHeight + 20;
        const margin = 10;

        // Check Inputs
        for (let i = 0; i < this.inputs.length; i++) {
            const px = this.x + margin;
            const py = startY + i * portSpacing;
            const dx = x - px;
            const dy = y - py;
            if (dx*dx + dy*dy < portRadius*portRadius) {
                return { type: 'input', index: i, node: this };
            }
        }

        // Check Outputs
        for (let i = 0; i < this.outputs.length; i++) {
            const px = this.x + this.width - margin;
            const py = startY + i * portSpacing;
            const dx = x - px;
            const dy = y - py;
            if (dx*dx + dy*dy < portRadius*portRadius) {
                return { type: 'output', index: i, node: this };
            }
        }
        return null;
    }

    // Returns the position for a link to connect to (center of the node for now, or nearest edge)
    // Deprecated for new links, but kept for compatibility if needed
    getConnectionPoint(targetPoint) {
        return {
            x: this.x + this.width / 2,
            y: this.y + this.height / 2
        };
    }

    render(ctx, zoom) {
        // LOD: Collapsed Mode
        if (zoom < 0.4) {
            // Draw Simplified Node
            ctx.fillStyle = this.headerColor;
            ctx.beginPath();
            ctx.roundRect(this.x, this.y, this.width, this.height, 8);
            ctx.fill();

            if (this.selected) {
                ctx.strokeStyle = this.selectedBorderColor;
                ctx.lineWidth = 2 / zoom; // Make it visible
                ctx.stroke();
            }

            // Scaled Title
            // Calculate scaling to fit width
            const fontSize = Math.min(this.height * 0.8, this.width * 0.2); // Large font
            ctx.fillStyle = '#fff';
            ctx.font = `bold ${fontSize}px Segoe UI`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.title, this.x + this.width/2, this.y + this.height/2);
            ctx.textAlign = 'left';
            ctx.textBaseline = 'alphabetic';
            return;
        }

        // Shadow
        if (zoom > 0.5) {
            ctx.shadowColor = 'rgba(0,0,0,0.5)';
            ctx.shadowBlur = 10 * zoom;
            ctx.shadowOffsetX = 5 * zoom;
            ctx.shadowOffsetY = 5 * zoom;
        }

        // Main Body
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.roundRect(this.x, this.y, this.width, this.height, 8);
        ctx.fill();

        ctx.shadowColor = 'transparent'; // Reset shadow

        // Header
        ctx.fillStyle = this.headerColor;
        ctx.beginPath();
        ctx.roundRect(this.x, this.y, this.width, this.headerHeight, [8, 8, 0, 0]);
        ctx.fill();

        // Border
        ctx.strokeStyle = this.selected ? this.selectedBorderColor : this.borderColor;
        ctx.lineWidth = this.selected ? 2 : 1;
        ctx.beginPath();
        ctx.roundRect(this.x, this.y, this.width, this.height, 8);
        ctx.stroke();

        // Title
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px Segoe UI, sans-serif';
        ctx.fillText(this.title, this.x + 10, this.y + 20);

        // Content (Multiline text)
        ctx.fillStyle = '#ccc';
        ctx.font = '12px Segoe UI, sans-serif';
        this.wrapText(ctx, this.content, this.x + 15, this.y + 50, this.width - 30, 16);

        // Draw Ports
        const portSpacing = 20;
        const startY = this.y + this.headerHeight + 20;
        const portRadius = 5;
        const margin = 10;

        // Inputs
        this.inputs.forEach((inp, i) => {
            const y = startY + i * portSpacing;
            // Dot
            ctx.fillStyle = '#999';
            ctx.beginPath();
            ctx.arc(this.x + margin, y, portRadius, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#111';
            ctx.stroke();
        });

        // Outputs
        this.outputs.forEach((out, i) => {
            const y = startY + i * portSpacing;
            // Dot
            ctx.fillStyle = '#999';
            ctx.beginPath();
            ctx.arc(this.x + this.width - margin, y, portRadius, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#111';
            ctx.stroke();
        });
    }

    wrapText(ctx, text, x, y, maxWidth, lineHeight) {
        const words = text.split(' ');
        let line = '';

        for(let n = 0; n < words.length; n++) {
            const testLine = line + words[n] + ' ';
            const metrics = ctx.measureText(testLine);
            const testWidth = metrics.width;
            if (testWidth > maxWidth && n > 0) {
                ctx.fillText(line, x, y);
                line = words[n] + ' ';
                y += lineHeight;
                if (y > this.y + this.height - 10) break; // Clip text
            }
            else {
                line = testLine;
            }
        }
        ctx.fillText(line, x, y);
    }
}
